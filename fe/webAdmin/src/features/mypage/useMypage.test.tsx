/**
 * useMypage (useUpdateProfile / useChangePassword) 테스트
 *
 * 검증 범위:
 *  - useUpdateProfile: 성공(alert.success + ME_QUERY_KEY·MY_INFO_QUERY_KEY invalidate)
 *  - useUpdateProfile: 실패 시 에러 전파 (alert.error는 전역 핸들러 위임)
 *  - useChangePassword: 성공(alert.success + onSuccess 콜백)
 *  - useChangePassword: 실패 시 에러 전파 (alert.error는 전역 핸들러 위임)
 *  - useChangePassword: onSuccess 미제공 시에도 안전
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'
import { MSG } from '@/shared/messages/ko'

import { MY_INFO_QUERY_KEY } from './queryKeys'
import { useChangePassword, useUpdateProfile } from './useMypage'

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

jest.mock('@repo/api/mypage', () => ({
  updateProfile: jest.fn(),
  updateChangePassword: jest.fn(),
  getMyInfo: jest.fn(),
}))

const { updateProfile: mockUpdateProfile, updateChangePassword: mockUpdateChangePassword } =
  jest.requireMock('@repo/api/mypage')

// ── 헬퍼 ─────────────────────────────────────────────────────────────────────

const createWrapper =
  (queryClient: QueryClient) =>
  ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

const createQueryClient = () =>
  new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('useUpdateProfile', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 alert.success 를 호출하고 ME_QUERY_KEY·MY_INFO_QUERY_KEY 를 invalidate 한다', async () => {
    mockUpdateProfile.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)

    const queryClient = createQueryClient()
    const invalidateSpy = jest.spyOn(queryClient, 'invalidateQueries')

    const { result } = renderHook(() => useUpdateProfile(), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.updateProfile({ userName: '홍길동', gender: 'M' })
    })

    expect(mockAlertSuccess).toHaveBeenCalledWith(MSG.profile.updated)
    expect(invalidateSpy).toHaveBeenCalledWith(expect.objectContaining({ queryKey: ME_QUERY_KEY }))
    expect(invalidateSpy).toHaveBeenCalledWith(
      expect.objectContaining({ queryKey: MY_INFO_QUERY_KEY })
    )
    expect(mockAlertError).not.toHaveBeenCalled()
  })

  it('실패 시 성공 알림 없이 종료한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateProfile.mockRejectedValue(new Error('서버 오류'))

    const queryClient = createQueryClient()

    const { result } = renderHook(() => useUpdateProfile(), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.updateProfile({ userName: '홍길동' })
    })

    expect(mockAlertError).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })
})

describe('useChangePassword', () => {
  beforeEach(() => jest.clearAllMocks())

  const validData = {
    currentPassword: 'OldPass1!',
    newPassword: 'NewPass1!',
    confirmPassword: 'NewPass1!',
  }

  it('성공 시 alert.success 를 호출하고 onSuccess 콜백을 실행한다', async () => {
    mockUpdateChangePassword.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)
    const onSuccess = jest.fn()

    const queryClient = createQueryClient()

    const { result } = renderHook(() => useChangePassword(onSuccess), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.changePassword(validData)
    })

    expect(mockAlertSuccess).toHaveBeenCalledWith(MSG.password.changed)
    expect(onSuccess).toHaveBeenCalledTimes(1)
    expect(mockAlertError).not.toHaveBeenCalled()
  })

  it('실패 시 성공 알림 없이 종료한다 (alert.error는 전역 핸들러 위임)', async () => {
    mockUpdateChangePassword.mockRejectedValue(new Error('비밀번호 오류'))

    const queryClient = createQueryClient()

    const { result } = renderHook(() => useChangePassword(), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await result.current.changePassword(validData)
    })

    expect(mockAlertError).not.toHaveBeenCalled()
    expect(mockAlertSuccess).not.toHaveBeenCalled()
  })

  it('onSuccess 미제공 시에도 성공 흐름이 안전하다', async () => {
    mockUpdateChangePassword.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)

    const queryClient = createQueryClient()

    const { result } = renderHook(() => useChangePassword(), {
      wrapper: createWrapper(queryClient),
    })

    await act(async () => {
      await expect(result.current.changePassword(validData)).resolves.toBeUndefined()
    })

    expect(mockAlertSuccess).toHaveBeenCalled()
    expect(mockAlertError).not.toHaveBeenCalled()
  })
})
