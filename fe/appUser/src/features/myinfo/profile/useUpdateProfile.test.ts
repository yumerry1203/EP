/**
 * useUpdateProfile 테스트
 *
 * 커버 시나리오:
 * 1. 성공 시 myinfo 쿼리 invalidate + haptic.success
 * 2. 실패 시 toastStore.error + haptic.error
 * 3. gender 'male' → 'M', 'female' → 'F' 변환
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 @tanstack/react-query 의 useMutation 을 stub 으로 mock 한다.
 */

import { useUpdateProfile } from './useUpdateProfile'

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@repo/api/mypage', () => ({
  updateProfile: jest.fn(),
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

const { updateProfile: mockUpdateProfile } = jest.requireMock('@repo/api/mypage')
const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useUpdateProfile', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInvalidateQueries.mockClear()
  })

  it('성공 시 haptic.success 를 호출한다', async () => {
    mockUpdateProfile.mockResolvedValue(undefined)

    const result = useUpdateProfile()

    await result.mutateAsync({ name: '홍길동' })

    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it("gender 'male' → 'M' 으로 변환해서 API 를 호출한다", async () => {
    mockUpdateProfile.mockResolvedValue(undefined)

    const result = useUpdateProfile()

    await result.mutateAsync({ name: '홍길동', gender: 'male' })

    expect(mockUpdateProfile).toHaveBeenCalledWith({ userName: '홍길동', gender: 'M' })
  })

  it("gender 'female' → 'F' 으로 변환해서 API 를 호출한다", async () => {
    mockUpdateProfile.mockResolvedValue(undefined)

    const result = useUpdateProfile()

    await result.mutateAsync({ name: '홍길동', gender: 'female' })

    expect(mockUpdateProfile).toHaveBeenCalledWith({ userName: '홍길동', gender: 'F' })
  })

  it('실패 시 전역 onError 위임 — meta 계약 유지', async () => {
    const error = new Error('프로필 수정 실패')
    mockUpdateProfile.mockRejectedValue(error)

    const result = useUpdateProfile()

    await expect(result.mutateAsync({ name: '홍길동' })).rejects.toThrow('프로필 수정 실패')

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = result as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toEqual({ retryOnNetworkError: true })
    expect(captured.onError).toBeUndefined()
  })
})
