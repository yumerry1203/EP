/**
 * 전역 MutationCache.onError 동작 (서버 message 그대로 · 폴백 없음 — conventions.md §mutation)
 *
 * 커버 시나리오:
 * 1. 서버 message 있음: haptic.error + 그 message 그대로 toast
 * 2. 서버 message 없음: toast 미발생 (haptic 만) — FE 폴백 없음
 * 3. meta.silent: 전역 표시 opt-out (특수 분기 훅·의도적 무표시)
 * 4. 시스템 에러 + meta.retryOnNetworkError: 풀스크린 오버레이(retry) — toast 미발생
 * 5. 시스템 에러 + opt-in 없음: 서버 message 없어 toast 미발생 (SystemErrorPage 미라우팅)
 */

import { queryClient } from './queryClient'

jest.mock('@/shared/lib/haptic', () => ({
  haptic: { error: jest.fn(), success: jest.fn() },
}))

const mockToastError = jest.fn()
jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: { getState: () => ({ error: mockToastError }) },
}))

const mockShow = jest.fn()
jest.mock('@/shared/stores/systemErrorStore', () => ({
  useSystemErrorStore: { getState: () => ({ show: mockShow }) },
}))

jest.mock('@/shared/config/api', () => ({
  // 서버 message 만 반환 (폴백 없음) — error.serverMessage 시뮬레이션, 없으면 default('') 반환
  getApiErrorMessage: (err: { serverMessage?: string } | null, def: string) =>
    err?.serverMessage ?? def,
}))

const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

const runFailingMutation = async (
  meta?: Record<string, unknown>,
  error: unknown = new Error('boom')
) => {
  const mutation = queryClient.getMutationCache().build(queryClient, {
    mutationFn: () => Promise.reject(error),
    meta,
    gcTime: 0, // 기본 5분 gc 타이머가 jest open-handle 로 남는 것 방지
  })
  await mutation.execute(undefined).catch(() => {})
  await new Promise((resolve) => setTimeout(resolve, 0)) // gc 타이머 flush
}

describe('queryClient 전역 MutationCache.onError', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    queryClient.getMutationCache().clear()
  })

  afterAll(() => {
    // 모듈 전역 QueryClient 의 gc 타이머 해제 — jest open-handle 방지
    queryClient.clear()
    queryClient.unmount()
  })

  it('서버 message 있음: haptic.error + 서버 message 그대로 toast', async () => {
    await runFailingMutation(undefined, { serverMessage: '행사를 찾을 수 없습니다.' })

    expect(mockHaptic.error).toHaveBeenCalledTimes(1)
    expect(mockToastError).toHaveBeenCalledWith('행사를 찾을 수 없습니다.')
    expect(mockShow).not.toHaveBeenCalled()
  })

  it('서버 message 없음: toast 미발생 (haptic 만, FE 폴백 없음)', async () => {
    await runFailingMutation(undefined, new Error('boom'))

    expect(mockHaptic.error).toHaveBeenCalledTimes(1)
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('meta.silent: 전역 표시 opt-out', async () => {
    await runFailingMutation({ silent: true }, { serverMessage: '무시될 메시지' })

    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('시스템 에러 + retryOnNetworkError: 오버레이만 (toast 미발생)', async () => {
    await runFailingMutation({ retryOnNetworkError: true }, { code: 'NETWORK_ERROR' })

    expect(mockShow).toHaveBeenCalledWith('network', expect.any(Function))
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('시스템 에러 + opt-in 없음: 서버 message 없어 toast 미발생', async () => {
    await runFailingMutation(undefined, { code: 'NETWORK_ERROR' })

    expect(mockShow).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('SESSION_SUPERSEDED: 세션 변경으로 폐기된 응답은 무음 (toast·haptic·오버레이 없음)', async () => {
    await runFailingMutation(
      { errorFallback: '저장에 실패했습니다.' },
      { code: 'SESSION_SUPERSEDED' }
    )

    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    expect(mockShow).not.toHaveBeenCalled()
  })
})
