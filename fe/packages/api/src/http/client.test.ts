/**
 * 응답 인터셉터 단위 테스트 (client.ts) + URL 헬퍼·apiPost 반환값 (api-client.ts)
 *
 * 검증 범위:
 *  - success:false / code≠1 / authEpoch 불일치 → SESSION_SUPERSEDED
 *  - ERR_CANCELED → REQUEST_ABORTED / response 없음 → NETWORK_ERROR
 *  - 403 → onForbidden 호출 / 429·13005 rate limit → refresh 없이 reject
 *  - JWT 에러(11xxx) 비공개 경로 → handleTokenRefresh 위임
 *  - JWT 에러(11xxx) 공개 경로(login) → handleTokenRefresh 미호출
 *  - UNAUTHORIZED(92001) 비공개 경로 → handleTokenRefresh 위임
 *  - HTTP 401 + code 없음 → early reject, handleTokenRefresh 미호출
 *  - buildApiUrl / buildSysApiUrl URL 조립
 *  - apiPost / apiPostSys: null data → undefined 정규화
 */
import type { AxiosError, AxiosInstance, AxiosResponse, InternalAxiosRequestConfig } from 'axios'
import axios from 'axios'

import { apiPost, apiPostSys, buildApiUrl, buildSysApiUrl } from './api-client'
import { getHttpClient, resetHttpClient } from './client'

// ── Mock 선언 ────────────────────────────────────────────────────────────────

jest.mock('axios')
jest.mock('./refresh', () => ({
  handleTokenRefresh: jest.fn().mockResolvedValue('retried'),
  resetRefreshState: jest.fn(),
}))
jest.mock('../setup', () => ({ getApiConfig: jest.fn() }))

const mockedAxios = axios as jest.Mocked<typeof axios>
const { handleTokenRefresh } = jest.requireMock('./refresh') as { handleTokenRefresh: jest.Mock }
const { getApiConfig } = jest.requireMock('../setup') as { getApiConfig: jest.Mock }

// ── 인터셉터 핸들러 캡처 ──────────────────────────────────────────────────────

type ReqHandlerFn = (c: InternalAxiosRequestConfig) => Promise<InternalAxiosRequestConfig>
type ResSuccessFn = (r: AxiosResponse) => unknown
type ResErrorFn = (e: unknown) => unknown

let resSuccess: ResSuccessFn
let resError: ResErrorFn
const mockPost = jest.fn()

const mockInstance = {
  interceptors: {
    request: {
      use: jest.fn((fn: ReqHandlerFn) => fn),
    },
    response: {
      use: jest.fn((s: ResSuccessFn, e: ResErrorFn) => {
        resSuccess = s
        resError = e
      }),
    },
  },
  post: mockPost,
} as unknown as AxiosInstance

mockedAxios.create.mockReturnValue(mockInstance)

// ── 공통 설정 ─────────────────────────────────────────────────────────────────

const mockClearTokens = jest.fn()
const mockOnAuthError = jest.fn()
const mockOnForbidden = jest.fn()
let mockEpoch = 0

const mockConfig = {
  baseURL: 'http://test',
  clientType: 'web' as const,
  version: 'v1' as const,
  getAccessToken: jest.fn().mockResolvedValue('at'),
  getRefreshToken: jest.fn().mockResolvedValue('rt'),
  setTokens: jest.fn(),
  clearTokens: mockClearTokens,
  onAuthError: mockOnAuthError,
  onForbidden: mockOnForbidden,
  getAuthEpoch: jest.fn(() => mockEpoch),
  publicPaths: ['login', 'mobileAuth/'],
  skipPaths: [],
  noGlobalRequestAbortPaths: ['login'],
}

// ── 테스트 헬퍼 ───────────────────────────────────────────────────────────────

const makeOkResponse = (data: object, epochAtSend?: number): AxiosResponse =>
  ({
    data,
    status: 200,
    statusText: 'OK',
    headers: {},
    config: { _authEpochAtSend: epochAtSend } as unknown as InternalAxiosRequestConfig,
  }) as AxiosResponse

const makeAxiosErr = (
  status: number,
  serverData: object,
  url = '/web/v1/endpoint',
  code?: string,
): AxiosError =>
  ({
    isAxiosError: true,
    response: { data: serverData, status, statusText: '', headers: {}, config: {} },
    config: { url } as InternalAxiosRequestConfig,
    message: 'axios error',
    code,
  }) as unknown as AxiosError

// ── 응답 인터셉터 테스트 ──────────────────────────────────────────────────────

describe('응답 인터셉터 (client.ts)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockEpoch = 0
    getApiConfig.mockReturnValue(mockConfig)
    resetHttpClient()
    getHttpClient() // createAxiosClient() 호출 → 인터셉터 핸들러 캡처
  })

  // ── 성공 경로 ────────────────────────────────────────────────────────────

  it('success:true + code:1 이면 응답을 그대로 반환한다', async () => {
    const resp = makeOkResponse({ code: 1, data: { id: 42 } })
    const result = await resSuccess(resp)
    expect(result).toBe(resp)
  })

  it('code 필드 없는 성공 응답은 그대로 반환한다', async () => {
    const resp = makeOkResponse({ data: { ok: true } })
    const result = await resSuccess(resp)
    expect(result).toBe(resp)
  })

  // ── success:false / code≠1 ────────────────────────────────────────────────

  it('success:false 이면 ApiError를 reject한다', async () => {
    const resp = makeOkResponse({ success: false, code: 31001, message: '로그인 실패' })
    await expect(resSuccess(resp)).rejects.toMatchObject({
      code: 31001,
      message: '로그인 실패',
    })
  })

  it('success:false + message 없으면 빈 문자열로 reject한다 (비즈 에러 문구는 서버 담당, FE 폴백 없음)', async () => {
    const resp = makeOkResponse({ success: false, code: 31001, message: '' })
    await expect(resSuccess(resp)).rejects.toMatchObject({ code: 31001, message: '' })
  })

  it('success 없이 code≠1 이면 ApiError를 reject한다', async () => {
    const resp = makeOkResponse({ code: 91002, message: '파라미터 오류' })
    await expect(resSuccess(resp)).rejects.toMatchObject({ code: 91002, message: '파라미터 오류' })
  })

  // ── SESSION_SUPERSEDED ────────────────────────────────────────────────────

  it('authEpoch 불일치(발송=0, 수신=1)이면 SESSION_SUPERSEDED를 reject한다', async () => {
    mockEpoch = 1 // 수신 시점 epoch가 발송 시점과 다름
    const resp = makeOkResponse({ code: 1, data: {} }, 0 /* epochAtSend */)
    await expect(resSuccess(resp)).rejects.toMatchObject({ code: 'SESSION_SUPERSEDED' })
  })

  it('authEpoch가 일치하면 정상 반환한다', async () => {
    mockEpoch = 5
    const resp = makeOkResponse({ code: 1, data: {} }, 5)
    const result = await resSuccess(resp)
    expect(result).toBe(resp)
  })

  // ── ERR_CANCELED ──────────────────────────────────────────────────────────

  it('ERR_CANCELED 이면 REQUEST_ABORTED를 reject한다', async () => {
    const err = { code: 'ERR_CANCELED' }
    await expect(resError(err)).rejects.toMatchObject({ code: 'REQUEST_ABORTED' })
  })

  // ── NETWORK_ERROR ─────────────────────────────────────────────────────────

  it('response 없는 에러(네트워크 오류)이면 NETWORK_ERROR를 reject한다', async () => {
    const err = { isAxiosError: true, response: undefined, config: {}, message: 'Network Error' }
    await expect(resError(err)).rejects.toMatchObject({ code: 'NETWORK_ERROR' })
  })

  // ── 403 onForbidden ───────────────────────────────────────────────────────

  it('403 응답이면 onForbidden을 호출하고 ApiError를 reject한다', async () => {
    const err = makeAxiosErr(403, { code: 92002, message: '접근 거부' })
    await expect(resError(err)).rejects.toMatchObject({ code: 92002, status: 403 })
    expect(mockOnForbidden).toHaveBeenCalledTimes(1)
  })

  // ── Rate limit (429 / 13005) ──────────────────────────────────────────────

  it('HTTP 429이면 refresh 없이 ApiError를 reject한다', async () => {
    const err = makeAxiosErr(429, { code: 13005, message: '요청 과다' })
    await expect(resError(err)).rejects.toMatchObject({ code: 13005 })
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })

  it('BIZ code 13005(rate limit)이면 HTTP 상태와 무관하게 refresh 없이 reject한다', async () => {
    const err = makeAxiosErr(401, { code: 13005, message: '요청 과다' })
    await expect(resError(err)).rejects.toMatchObject({ code: 13005 })
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })

  it("string '13005'도 rate limit으로 처리한다", async () => {
    const err = makeAxiosErr(401, { code: '13005', message: '요청 과다' })
    await expect(resError(err)).rejects.toBeDefined()
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })

  // ── JWT 에러 → refresh 위임 ───────────────────────────────────────────────

  it('JWT 에러(11001) + 비공개 경로이면 handleTokenRefresh를 호출한다', async () => {
    const err = makeAxiosErr(401, { code: 11001, message: '토큰 만료' }, '/web/v1/event/getEventList')
    await resError(err)
    expect(handleTokenRefresh).toHaveBeenCalledTimes(1)
  })

  it('JWT 에러(11999) + 비공개 경로이면 handleTokenRefresh를 호출한다', async () => {
    const err = makeAxiosErr(401, { code: 11999, message: '토큰 변조' }, '/web/v1/user/getMe')
    await resError(err)
    expect(handleTokenRefresh).toHaveBeenCalledTimes(1)
  })

  it('JWT 에러 + 공개 경로(login)이면 handleTokenRefresh를 호출하지 않는다', async () => {
    const err = makeAxiosErr(401, { code: 11001, message: '토큰 만료' }, '/web/v1/login')
    await expect(resError(err)).rejects.toMatchObject({ code: 11001 })
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })

  it('JWT 에러 + 공개 경로(mobileAuth/)이면 handleTokenRefresh를 호출하지 않는다', async () => {
    const err = makeAxiosErr(401, { code: 11001, message: '토큰 만료' }, '/web/v1/mobileAuth/sendOtp')
    await expect(resError(err)).rejects.toMatchObject({ code: 11001 })
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })

  it('UNAUTHORIZED(92001) + 비공개 경로이면 handleTokenRefresh를 호출한다', async () => {
    const err = makeAxiosErr(401, { code: 92001, message: '인증 없음' }, '/web/v1/event/getEventList')
    await resError(err)
    expect(handleTokenRefresh).toHaveBeenCalledTimes(1)
  })

  it('HTTP 401(code 없음)이면 handleTokenRefresh를 호출하지 않는다', async () => {
    const err = makeAxiosErr(401, {}, '/web/v1/endpoint')
    // code 없음 → early reject(status 기반 ApiError), refresh 분기 미진입
    await (resError(err) as Promise<unknown>).catch(() => {})
    expect(handleTokenRefresh).not.toHaveBeenCalled()
  })
})

// ── URL 헬퍼 테스트 (api-client.ts) ──────────────────────────────────────────

describe('buildApiUrl / buildSysApiUrl (api-client.ts)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getApiConfig.mockReturnValue(mockConfig)
    resetHttpClient()
    getHttpClient()
  })

  it('buildApiUrl은 /web/v1 접두사로 URL을 조립한다', () => {
    expect(buildApiUrl('/event/getEventList')).toBe('/web/v1/event/getEventList')
  })

  it('buildApiUrl은 슬래시 없는 경로도 처리한다', () => {
    expect(buildApiUrl('login')).toBe('/web/v1/login')
  })

  it('buildApiUrl은 version override를 반영한다', () => {
    expect(buildApiUrl('/feature', { version: 'v2' })).toBe('/web/v2/feature')
  })

  it('buildSysApiUrl은 /sys/v1 접두사로 URL을 조립한다', () => {
    expect(buildSysApiUrl('/commonCode/getCommonCodeGroupedList')).toBe(
      '/sys/v1/commonCode/getCommonCodeGroupedList',
    )
  })

  it('buildSysApiUrl은 version override를 반영한다', () => {
    expect(buildSysApiUrl('/sse/connect', 'v2')).toBe('/sys/v2/sse/connect')
  })
})

// ── apiPost / apiPostSys 반환값 테스트 (api-client.ts) ───────────────────────

describe('apiPost / apiPostSys 반환값 (api-client.ts)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    getApiConfig.mockReturnValue(mockConfig)
    resetHttpClient()
    getHttpClient()
  })

  it('apiPost는 response.data.data를 반환한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: { id: 42, name: '테스트' } } })
    const result = await apiPost<{ id: number; name: string }>('/event/getEventList')
    expect(result).toEqual({ id: 42, name: '테스트' })
  })

  it('apiPost는 data가 null이면 undefined를 반환한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: null } })
    const result = await apiPost('/action/doSomething')
    expect(result).toBeUndefined()
  })

  it('apiPost는 data가 undefined이면 undefined를 반환한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1 } })
    const result = await apiPost('/action/doSomething')
    expect(result).toBeUndefined()
  })

  it('apiPost는 올바른 URL로 post를 호출한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: null } })
    await apiPost('/event/getEventList', { pageNum: 1 })
    expect(mockPost).toHaveBeenCalledWith('/web/v1/event/getEventList', { pageNum: 1 })
  })

  it('apiPostSys는 response.data.data를 반환한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: [{ codeId: 'M', codeName: '남성' }] } })
    const result = await apiPostSys<{ codeId: string; codeName: string }[]>(
      '/commonCode/getCommonCodeGroupedList',
    )
    expect(result).toEqual([{ codeId: 'M', codeName: '남성' }])
  })

  it('apiPostSys는 data가 null이면 undefined를 반환한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: null } })
    const result = await apiPostSys('/sys/action')
    expect(result).toBeUndefined()
  })

  it('apiPostSys는 /sys/v1 URL로 post를 호출한다', async () => {
    mockPost.mockResolvedValue({ data: { code: 1, data: null } })
    await apiPostSys('/commonCode/getCommonCodeGroupedList')
    expect(mockPost).toHaveBeenCalledWith(
      '/sys/v1/commonCode/getCommonCodeGroupedList',
      {},
    )
  })
})
