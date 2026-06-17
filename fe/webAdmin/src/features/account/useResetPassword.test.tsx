/**
 * useResetPassword 테스트
 *
 * 검증 범위:
 *  - 인증 정보(resetPwEmail/resetPwAuthKey) null → alert.error + early return
 *  - 성공 → clear() + alert.success + onSuccess
 *  - 실패 → 에러 전파 (alert.error는 전역 핸들러 위임)
 *  - onSuccess 미제공 시 안전
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useResetPassword } from './useResetPassword'

// ── mock 설정 ────────────────────────────────────────────────────────────────

const mockAlertSuccess = jest.fn()
const mockAlertError = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: {
      success: mockAlertSuccess,
      error: mockAlertError,
    },
  }),
}))

jest.mock('@repo/api/account', () => ({
  updateResetPassword: jest.fn(),
}))

const { updateResetPassword: mockResetPasswordApi } = jest.requireMock('@repo/api/account')

// ── accountRecoveryStore mock ─────────────────────────────────────────────────

const mockClear = jest.fn()
let mockResetPwEmail: string | null = 'test@example.com'
let mockResetPwAuthKey: string | null = 'AUTH_KEY_123'

jest.mock('@/shared/stores/accountRecoveryStore', () => ({
  useAccountRecoveryStore: (selector: (s: {
    resetPwEmail: string | null
    resetPwAuthKey: string | null
    clear: () => void
  }) => unknown) =>
    selector({
      get resetPwEmail() {
        return mockResetPwEmail
      },
      get resetPwAuthKey() {
        return mockResetPwAuthKey
      },
      clear: mockClear,
    }),
}))

// ── 헬퍼 ─────────────────────────────────────────────────────────────────────

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const validFormData = {
  newPassword: 'NewPass1!',
  confirmPassword: 'NewPass1!',
}

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useResetPassword', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockResetPwEmail = 'test@example.com'
    mockResetPwAuthKey = 'AUTH_KEY_123'
  })

  it('resetPwEmail 이 null 이면 alert.error 후 early return 한다', async () => {
    mockResetPwEmail = null
    mockAlertError.mockResolvedValue(undefined)

    const { result } = renderHook(() => useResetPassword(), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.resetPassword(validFormData)
    })

    expect(mockAlertError).toHaveBeenCalledWith(
      '인증 정보가 만료되었습니다. 비밀번호 찾기를 다시 진행해 주세요.'
    )
    expect(mockResetPasswordApi).not.toHaveBeenCalled()
    expect(mockClear).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })

  it('resetPwAuthKey 가 null 이면 alert.error 후 early return 한다', async () => {
    mockResetPwAuthKey = null
    mockAlertError.mockResolvedValue(undefined)

    const { result } = renderHook(() => useResetPassword(), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.resetPassword(validFormData)
    })

    expect(mockAlertError).toHaveBeenCalledWith(
      '인증 정보가 만료되었습니다. 비밀번호 찾기를 다시 진행해 주세요.'
    )
    expect(mockResetPasswordApi).not.toHaveBeenCalled()
    expect(mockClear).not.toHaveBeenCalled()
  })

  it('성공 시 clear() 를 호출하고, alert.success 후 onSuccess 를 실행한다', async () => {
    mockResetPasswordApi.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)
    const onSuccess = jest.fn()

    const { result } = renderHook(() => useResetPassword(onSuccess), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.resetPassword(validFormData)
    })

    expect(mockResetPasswordApi).toHaveBeenCalledWith(
      'AUTH_KEY_123',
      'test@example.com',
      validFormData.newPassword,
      validFormData.confirmPassword
    )
    expect(mockClear).toHaveBeenCalledTimes(1)
    expect(mockAlertSuccess).toHaveBeenCalledWith(
      '비밀번호 변경이 완료되었습니다. 다시 로그인해 주세요.'
    )
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(mockAlertError).not.toHaveBeenCalled()
  })

  it('API 실패 시 성공 흐름 없이 종료한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockResetPasswordApi.mockRejectedValue(new Error('비밀번호 변경 실패'))

    const { result } = renderHook(() => useResetPassword(), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await result.current.resetPassword(validFormData)
    })

    expect(mockAlertError).not.toHaveBeenCalled()
    expect(mockClear).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })

  it('onSuccess 미제공 시에도 성공 흐름이 안전하다', async () => {
    mockResetPasswordApi.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)

    const { result } = renderHook(() => useResetPassword(), {
      wrapper: createWrapper(),
    })

    await act(async () => {
      await expect(result.current.resetPassword(validFormData)).resolves.toBeUndefined()
    })

    expect(mockAlertSuccess).toHaveBeenCalled()
    expect(mockAlertError).not.toHaveBeenCalled()
  })
})
