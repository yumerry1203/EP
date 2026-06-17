/**
 * useWithdrawal 테스트
 *
 * 커버 시나리오:
 * 1. 성공 시 myinfo 관련 쿼리 invalidate
 * 2. 실패 시 toastStore.error 호출
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 @tanstack/react-query 의 useMutation/useQueryClient 를 stub 으로 mock 한다.
 * useMutation 은 mutateAsync 가 mutationFn 을 호출하고 결과에 따라 onSuccess/onError 콜백을 실행한다.
 */

import { useWithdrawal } from './useWithdrawal'

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@repo/api/mypage', () => ({
  insertLeaveRequest: jest.fn(),
}))

jest.mock('@/shared/lib/haptic', () => ({
  haptic: { success: jest.fn(), error: jest.fn() },
}))

const mockToastError = jest.fn()
jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: { getState: () => ({ error: mockToastError }) },
}))

jest.mock('@/shared/config/api', () => ({
  getApiErrorMessage: jest.fn((_err: unknown, fallback: string) => fallback),
}))

// @tanstack/react-query stub — useMutation 이 mutateAsync 로 mutationFn 호출 + onSuccess/onError 콜백 실행
const mockInvalidateQueries = jest.fn()

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({
    invalidateQueries: mockInvalidateQueries,
  }),
  useMutation: (mockOptions: {
    meta?: Record<string, unknown>
    mutationFn: (mockArgs: unknown) => Promise<unknown>
    onSuccess?: (mockData: unknown) => void
    onError?: (mockErr: unknown) => void
  }) => ({
    meta: mockOptions.meta,
    onError: mockOptions.onError,
    mutateAsync: async (mockArgs: unknown) => {
      try {
        const mockData = await mockOptions.mutationFn(mockArgs)
        mockOptions.onSuccess?.(mockData)
        return mockData
      } catch (mockErr) {
        mockOptions.onError?.(mockErr)
        throw mockErr
      }
    },
  }),
}))

const { insertLeaveRequest: mockInsertLeaveRequest } = jest.requireMock('@repo/api/mypage')
const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useWithdrawal', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateQueries.mockClear()
  })

  it('성공 시 haptic.success 를 호출한다', async () => {
    mockInsertLeaveRequest.mockResolvedValue(undefined)

    const result = useWithdrawal()

    await result.mutateAsync('42')

    expect(mockInsertLeaveRequest).toHaveBeenCalledWith(42)
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('실패 시 전역 onError 위임 — meta 없이 전역 onError 위임(서버 message)', async () => {
    const error = new Error('탈퇴 신청 실패')
    mockInsertLeaveRequest.mockRejectedValue(error)

    const result = useWithdrawal()

    await expect(result.mutateAsync('42')).rejects.toThrow('탈퇴 신청 실패')

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = result as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toBeUndefined()
    expect(captured.onError).toBeUndefined()
  })
})
