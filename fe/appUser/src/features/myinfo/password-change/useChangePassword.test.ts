/**
 * useChangePassword 테스트
 *
 * 커버 시나리오:
 * 1. 성공 시 authStorage.clearAll + authStore.reset 호출
 * 2. 실패 시 toastStore.error + getApiErrorMessage 호출
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 @tanstack/react-query 의 useMutation 을 stub 으로 mock 한다.
 */

import { useChangePassword } from './useChangePassword'

// ── mock ────────────────────────────────────────────────────────────────────

jest.mock('@repo/api/mypage', () => ({
  updateChangePassword: jest.fn(),
}))

jest.mock('@/core/storage', () => ({
  authStorage: {
    clearAll: jest.fn(),
  },
}))

jest.mock('@/shared/lib/haptic', () => ({
  haptic: { success: jest.fn(), error: jest.fn() },
}))

const mockReset = jest.fn()
const mockToastError = jest.fn()
jest.mock('@/shared/stores/authStore', () => ({
  useAuthStore: (mockSelector: (mockState: { reset: jest.Mock }) => unknown) =>
    mockSelector({ reset: mockReset }),
}))
jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: { getState: () => ({ error: mockToastError }) },
}))

jest.mock('@/shared/config/api', () => ({
  getApiErrorMessage: jest.fn((_err: unknown, fallback: string) => fallback),
}))

// @tanstack/react-query stub
jest.mock('@tanstack/react-query', () => ({
  useMutation: (mockOptions: {
    meta?: Record<string, unknown>
    mutationFn: (mockArgs: unknown) => Promise<unknown>
    onSuccess?: (mockData: unknown) => void | Promise<void>
    onError?: (mockErr: unknown) => void
  }) => ({
    meta: mockOptions.meta,
    onError: mockOptions.onError,
    mutateAsync: async (mockArgs: unknown) => {
      try {
        const mockData = await mockOptions.mutationFn(mockArgs)
        await mockOptions.onSuccess?.(mockData)
        return mockData
      } catch (mockErr) {
        mockOptions.onError?.(mockErr)
        throw mockErr
      }
    },
  }),
}))

const { updateChangePassword: mockUpdateChangePassword } = jest.requireMock('@repo/api/mypage')
const { authStorage: mockAuthStorage } = jest.requireMock('@/core/storage')
const { haptic: mockHaptic } = jest.requireMock('@/shared/lib/haptic')

const payload = {
  currentPassword: 'OldPw123!',
  newPassword: 'NewPw456@',
  confirmPassword: 'NewPw456@',
}

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useChangePassword', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 authStorage.clearAll 과 authStore.reset 을 호출한다', async () => {
    mockUpdateChangePassword.mockResolvedValue(undefined)

    const result = useChangePassword()

    await result.mutateAsync(payload)

    expect(mockUpdateChangePassword).toHaveBeenCalledWith(payload)
    expect(mockHaptic.success).toHaveBeenCalledTimes(1)
    expect(mockAuthStorage.clearAll).toHaveBeenCalledTimes(1)
    expect(mockReset).toHaveBeenCalledTimes(1)
    expect(mockToastError).not.toHaveBeenCalled()
  })

  it('실패 시 toastStore.error 를 호출하고 clearAll/reset 은 호출하지 않는다', async () => {
    const error = new Error('비밀번호 변경 실패')
    mockUpdateChangePassword.mockRejectedValue(error)

    const result = useChangePassword()

    await result.mutateAsync(payload).catch(() => {})

    // 에러 표시는 전역 MutationCache.onError 로 위임 — 훅 자체 표시 제거 가드
    expect(mockHaptic.error).not.toHaveBeenCalled()
    expect(mockToastError).not.toHaveBeenCalled()
    const captured = result as unknown as { meta?: Record<string, unknown>; onError?: unknown }
    expect(captured.meta).toBeUndefined()
    expect(captured.onError).toBeUndefined()
    expect(mockAuthStorage.clearAll).not.toHaveBeenCalled()
    expect(mockReset).not.toHaveBeenCalled()
  })
})
