/**
 * handleTokenRefresh 단위 테스트
 *
 * 검증 범위:
 *  - 정상 refresh: 새 토큰으로 setTokens 호출 후 원본 요청 재시도
 *  - 동시 요청 큐잉: refresh 중 추가 요청은 큐에 대기 → 토큰 발급 후 한 번에 재시도
 *  - refreshToken 없음 (큐 없음): onAuthError + clearTokens 즉시 호출
 *  - refreshToken 없음 (큐 있음): getRefreshToken이 async이므로 isRefreshing=true 상태에서 큐에 들어온 요청들도 reject
 *  - refresh API 실패: onAuthError + clearTokens 호출, 큐 전체 reject
 *  - _retry=true 재진입 방지
 */
import axios from 'axios'
import type { InternalAxiosRequestConfig } from 'axios'

import { resetRefreshState, handleTokenRefresh } from './refresh'

jest.mock('axios')
const mockedAxiosPost = axios.post as jest.Mock

// ── setup helpers ────────────────────────────────────────────────────────────

const mockSetTokens = jest.fn()
const mockClearTokens = jest.fn()
const mockOnAuthError = jest.fn()
const mockGetRefreshToken = jest.fn()

const MOCK_BASE_URL = 'http://localhost:9999'

const mockApiConfig = {
  baseURL: MOCK_BASE_URL,
  clientType: 'web' as const,
  version: 'v1' as const,
  getRefreshToken: mockGetRefreshToken,
  peekRefreshTokenForSupersedeCheck: undefined as (() => string | null) | undefined,
  setTokens: mockSetTokens,
  clearTokens: mockClearTokens,
  onAuthError: mockOnAuthError,
  wrapTokenRefreshExecution: undefined as (<T>(fn: () => Promise<T>) => Promise<T>) | undefined,
  getRequestAbortSignal: undefined as (() => AbortSignal) | undefined,
  getAuthEpoch: undefined as (() => number) | undefined,
}

jest.mock('../setup', () => ({
  getApiConfig: () => mockApiConfig,
}))

jest.mock('../config', () => ({
  buildApiUrl: (_path: string, opts: { clientType: string; version: string }) =>
    `/${opts.clientType}/${opts.version}${_path}`,
}))

const makeRequest = (url = '/web/v1/some-api', retry = false): InternalAxiosRequestConfig & { _retry?: boolean } => ({
  url,
  method: 'GET',
  headers: {} as InternalAxiosRequestConfig['headers'],
  _retry: retry,
})

const apiError = { code: 11001, message: '토큰 만료', status: 401 }

const mockRetry = jest.fn()

// ── 테스트 ──────────────────────────────────────────────────────────────────

describe('handleTokenRefresh', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetRefreshState()
    mockApiConfig.wrapTokenRefreshExecution = undefined
    mockApiConfig.getAuthEpoch = undefined
    mockApiConfig.getRequestAbortSignal = undefined
    mockApiConfig.peekRefreshTokenForSupersedeCheck = undefined
  })

  it('refreshToken이 없으면 onAuthError와 clearTokens를 호출하고 reject한다', async () => {
    mockGetRefreshToken.mockResolvedValue(null)

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toEqual(apiError)

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(apiError)
    expect(mockRetry).not.toHaveBeenCalled()
  })

  it('refreshToken이 없을 때 큐에 대기 중인 요청들도 reject한다', async () => {
    // getRefreshToken이 async이므로, isRefreshing=true 세팅 후 await 사이에
    // 다른 요청이 큐에 진입할 수 있다 → null 반환 시 큐도 reject 되어야 함
    let resolveGetRefreshToken!: (value: string | null) => void
    mockGetRefreshToken.mockReturnValue(
      new Promise<string | null>((res) => { resolveGetRefreshToken = res })
    )

    const req1 = makeRequest('/api/first')
    const req2 = makeRequest('/api/second')

    const p1 = handleTokenRefresh(req1, apiError, mockRetry)
    // isRefreshing=true 상태에서 req2 진입 → failedQueue에 push
    const p2 = handleTokenRefresh(req2, apiError, mockRetry)

    resolveGetRefreshToken(null)

    await expect(p1).rejects.toEqual(apiError)
    await expect(p2).rejects.toEqual(apiError)

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(apiError)
    expect(mockRetry).not.toHaveBeenCalled()
  })

  it('refresh HTTP 200 + success:false 이면 ApiError로 onAuthError·clearTokens 한다', async () => {
    mockGetRefreshToken.mockResolvedValue('rt')
    mockedAxiosPost.mockResolvedValue({
      status: 200,
      data: {
        success: false,
        code: 31016,
        message: '비정상적인 토큰 사용이 감지되었습니다.',
      },
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 31016,
      message: '비정상적인 토큰 사용이 감지되었습니다.',
    })

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 31016 })
    )
  })

  it('refresh HTTP 200 + success는 없고 code만 비정상이면(31016) envelope 오류로 onAuthError·clearTokens 한다', async () => {
    mockGetRefreshToken.mockResolvedValue('rt')
    mockedAxiosPost.mockResolvedValue({
      status: 200,
      data: {
        code: 31016,
        message: '비정상적인 토큰 사용이 감지되었습니다.',
      },
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 31016,
    })

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
  })

  it('200 + success:false(31016 REUSE_DETECTED) 이후 peek RT가 POST에 실은 RT와 다르면 SESSION_SUPERSEDED로 처리한다', async () => {
    mockGetRefreshToken.mockResolvedValueOnce('old-rt')
    mockApiConfig.peekRefreshTokenForSupersedeCheck = () => 'new-rt-by-other-tab'
    mockedAxiosPost.mockResolvedValue({
      status: 200,
      data: {
        success: false,
        code: 31016,
        message: '비정상적인 토큰 사용이 감지되었습니다.',
      },
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 'SESSION_SUPERSEDED',
    })

    // 다른 탭이 이미 새 세션을 수립했으므로 clearTokens·onAuthError 호출하지 않음
    expect(mockClearTokens).not.toHaveBeenCalled()
    expect(mockOnAuthError).not.toHaveBeenCalled()
  })

  it('200 + success:false(31016) 이후 peek RT가 POST에 실은 RT와 같으면 clearTokens·onAuthError를 호출한다', async () => {
    mockGetRefreshToken.mockResolvedValue('same-rt')
    mockApiConfig.peekRefreshTokenForSupersedeCheck = () => 'same-rt'
    mockedAxiosPost.mockResolvedValue({
      status: 200,
      data: {
        success: false,
        code: 31016,
        message: '비정상적인 토큰 사용이 감지되었습니다.',
      },
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 31016,
    })

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(expect.objectContaining({ code: 31016 }))
  })

  it('clearTokens에 lastRefreshTokenUsed context를 전달한다', async () => {
    mockGetRefreshToken.mockResolvedValue('the-rt')
    mockedAxiosPost.mockRejectedValue(new Error('network error'))

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toBeDefined()

    expect(mockClearTokens).toHaveBeenCalledWith({ lastRefreshTokenUsed: 'the-rt' })
  })

  it('refresh 성공 시 setTokens를 호출하고 원본 요청을 재시도한다', async () => {
    mockGetRefreshToken.mockResolvedValue('old-refresh-token')
    mockedAxiosPost.mockResolvedValue({
      data: {
        code: 1,
        data: {
          type: 'LOGIN_COMPLETE',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresInSeconds: 3600,
          issuedAt: new Date().toISOString(),
        },
      },
    })
    mockRetry.mockResolvedValue({ data: 'retried response' })

    const req = makeRequest()
    await handleTokenRefresh(req, apiError, mockRetry)

    expect(mockSetTokens).toHaveBeenCalledWith('new-access-token', 'new-refresh-token')
    expect(mockRetry).toHaveBeenCalledTimes(1)
    expect(req.headers?.Authorization).toBe('Bearer new-access-token')
  })

  it('refresh 성공 시 큐에 대기 중인 요청들에 새 토큰을 전달한다', async () => {
    mockGetRefreshToken.mockResolvedValue('old-refresh-token')

    // refresh가 즉시 완료되지 않도록 Promise로 제어
    let resolveRefresh!: (value: unknown) => void
    const refreshPromise = new Promise((res) => { resolveRefresh = res })
    mockedAxiosPost.mockReturnValue(refreshPromise)

    mockRetry.mockResolvedValue({ data: 'ok' })

    // 첫 번째 요청: refresh 시작
    const req1 = makeRequest('/api/first')
    const req2 = makeRequest('/api/second')
    const req3 = makeRequest('/api/third')

    const p1 = handleTokenRefresh(req1, apiError, mockRetry)
    // refresh 진행 중에 2, 3번 요청도 진입 → 큐 대기
    const p2 = handleTokenRefresh(req2, apiError, mockRetry)
    const p3 = handleTokenRefresh(req3, apiError, mockRetry)

    // refresh 완료
    resolveRefresh({
      data: {
        code: 1,
        data: {
          type: 'LOGIN_COMPLETE',
          accessToken: 'queued-access-token',
          refreshToken: 'queued-refresh-token',
          expiresInSeconds: 3600,
          issuedAt: new Date().toISOString(),
        },
      },
    })

    await Promise.all([p1, p2, p3])

    // axios.post (refresh)는 단 1회만 호출
    expect(mockedAxiosPost).toHaveBeenCalledTimes(1)
    // 3개 요청 모두 retry
    expect(mockRetry).toHaveBeenCalledTimes(3)
    // 큐 요청들도 새 토큰으로 Authorization 헤더 설정
    expect(req2.headers?.Authorization).toBe('Bearer queued-access-token')
    expect(req3.headers?.Authorization).toBe('Bearer queued-access-token')
  })

  it('refresh API 실패 시 onAuthError + clearTokens를 호출하고 큐를 reject한다', async () => {
    mockGetRefreshToken.mockResolvedValue('valid-refresh-token')

    let rejectRefresh!: (reason: unknown) => void
    const refreshPromise = new Promise((_res, rej) => {
      rejectRefresh = rej
    })
    mockedAxiosPost.mockReturnValue(refreshPromise)

    const req1 = makeRequest('/api/first')
    const req2 = makeRequest('/api/second')

    const p1 = handleTokenRefresh(req1, apiError, mockRetry)
    const p2 = handleTokenRefresh(req2, apiError, mockRetry)

    rejectRefresh(new Error('network error'))

    await expect(p1).rejects.toBeDefined()
    await expect(p2).rejects.toBeDefined()

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(apiError)
    expect(mockRetry).not.toHaveBeenCalled()
  })

  it('_retry=true인 요청은 refresh 없이 즉시 reject한다', async () => {
    const retryReq = makeRequest('/api/already-retried', true)

    await expect(handleTokenRefresh(retryReq, apiError, mockRetry)).rejects.toEqual(apiError)

    expect(mockGetRefreshToken).not.toHaveBeenCalled()
    expect(mockedAxiosPost).not.toHaveBeenCalled()
  })

  it('refresh 응답에 accessToken이 없으면 ApiError(onAuthError)로 처리한다', async () => {
    mockGetRefreshToken.mockResolvedValue('old-token')
    mockedAxiosPost.mockResolvedValue({
      status: 200,
      data: { code: 1, data: { type: 'LOGIN_COMPLETE' } }, // accessToken 누락
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 'REFRESH_RESPONSE_INCOMPLETE',
      message: 'refresh 응답에 accessToken/refreshToken 없음',
      status: 200,
    })

    expect(mockClearTokens).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledTimes(1)
    expect(mockOnAuthError).toHaveBeenCalledWith(
      expect.objectContaining({ code: 'REFRESH_RESPONSE_INCOMPLETE' }),
    )
  })

  it('refresh 응답 직전 세션 세대가 바뀌면 setTokens·onAuthError 없이 SESSION_SUPERSEDED로 reject한다', async () => {
    let epoch = 0
    mockApiConfig.getAuthEpoch = () => epoch
    mockGetRefreshToken.mockResolvedValue('rt')
    mockedAxiosPost.mockImplementation(async () => {
      epoch += 1
      return {
        data: {
          code: 1,
          data: {
            type: 'LOGIN_COMPLETE',
            accessToken: 'at',
            refreshToken: 'new-rt',
            expiresInSeconds: 3600,
            issuedAt: new Date().toISOString(),
          },
        },
      }
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 'SESSION_SUPERSEDED',
    })

    expect(mockSetTokens).not.toHaveBeenCalled()
    expect(mockOnAuthError).not.toHaveBeenCalled()
    expect(mockClearTokens).not.toHaveBeenCalled()
  })

  it('refresh API 실패 직전 getAuthEpoch 가 바뀌면(다탭 재로그인) clearTokens·onAuthError 를 호출하지 않는다', async () => {
    let epoch = 1
    mockApiConfig.getAuthEpoch = () => epoch
    mockGetRefreshToken.mockResolvedValue('stale-rt')
    mockedAxiosPost.mockImplementation(async () => {
      epoch = 2
      throw new Error('서버: 이전 refresh 거부')
    })

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 'SESSION_SUPERSEDED',
    })

    expect(mockClearTokens).not.toHaveBeenCalled()
    expect(mockOnAuthError).not.toHaveBeenCalled()
  })

  it('POST 에 실은 RT 와 peek RT 가 다르면(다탭이 새 토큰으로 덮음) onAuthError 를 호출하지 않는다', async () => {
    mockApiConfig.getAuthEpoch = undefined
    mockGetRefreshToken.mockResolvedValueOnce('old-rt')
    mockApiConfig.peekRefreshTokenForSupersedeCheck = () => 'new-rt-wrote-by-other-tab'
    mockedAxiosPost.mockRejectedValue(new Error('invalid old rt'))

    await expect(handleTokenRefresh(makeRequest(), apiError, mockRetry)).rejects.toMatchObject({
      code: 'SESSION_SUPERSEDED',
    })

    expect(mockGetRefreshToken).toHaveBeenCalled()
    expect(mockClearTokens).not.toHaveBeenCalled()
    expect(mockOnAuthError).not.toHaveBeenCalled()
  })

  it('다탭 RT 교체 감지 시 큐 대기 요청도 SESSION_SUPERSEDED 로 reject한다', async () => {
    mockApiConfig.getAuthEpoch = undefined

    let rejectRefresh!: (reason: unknown) => void
    const refreshPromise = new Promise((_res, rej) => {
      rejectRefresh = rej
    })
    mockedAxiosPost.mockReturnValue(refreshPromise)

    mockGetRefreshToken.mockResolvedValueOnce('old-rt')
    mockApiConfig.peekRefreshTokenForSupersedeCheck = () => 'new-rt-by-other-tab'

    const req1 = makeRequest('/api/first')
    const req2 = makeRequest('/api/second')
    const p1 = handleTokenRefresh(req1, apiError, mockRetry)
    const p2 = handleTokenRefresh(req2, apiError, mockRetry)

    rejectRefresh(new Error('invalid old rt'))
    // Promise가 이미 rejected 상태이므로 resolveRefresh 불필요

    await expect(p1).rejects.toMatchObject({ code: 'SESSION_SUPERSEDED' })
    await expect(p2).rejects.toMatchObject({ code: 'SESSION_SUPERSEDED' })

    expect(mockClearTokens).not.toHaveBeenCalled()
    expect(mockOnAuthError).not.toHaveBeenCalled()
    expect(mockRetry).not.toHaveBeenCalled()
  })

  it('wrapTokenRefreshExecution이 있으면 refresh 본문을 그 래퍼 안에서 실행한다', async () => {
    const wrapSpy = jest.fn((fn: () => Promise<string>) => fn())
    mockApiConfig.wrapTokenRefreshExecution = wrapSpy as <T>(fn: () => Promise<T>) => Promise<T>

    mockGetRefreshToken.mockResolvedValue('old-refresh-token')
    mockedAxiosPost.mockResolvedValue({
      data: {
        code: 1,
        data: {
          type: 'LOGIN_COMPLETE',
          accessToken: 'new-access-token',
          refreshToken: 'new-refresh-token',
          expiresInSeconds: 3600,
          issuedAt: new Date().toISOString(),
        },
      },
    })
    mockRetry.mockResolvedValue({ data: 'ok' })

    await handleTokenRefresh(makeRequest(), apiError, mockRetry)

    expect(wrapSpy).toHaveBeenCalledTimes(1)
    expect(mockSetTokens).toHaveBeenCalledWith('new-access-token', 'new-refresh-token')
  })
})
