import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import type { InviteMemberFormData } from '@/features/company/group/inviteMemberSchema'

import { useGroupInviteMember } from './useGroupInviteMember'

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

jest.mock('@repo/api/user-manage', () => ({
  insertInviteUser: jest.fn(),
}))

jest.mock('@/features/company/group/queryKeys', () => ({
  invalidateGroupQueries: jest.fn(() => Promise.resolve()),
}))

const { insertInviteUser: mockInsertInviteUser } = jest.requireMock('@repo/api/user-manage')
const { invalidateGroupQueries: mockInvalidateGroupQueries } = jest.requireMock(
  '@/features/company/group/queryKeys'
)

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

const baseValues: InviteMemberFormData = {
  email: 'invitee@example.com',
  userName: '홍길동',
  mobileNo: '01012345678',
  userRole: 'A',
  orgnzNo: '5',
  officePosition: '10',
  officeDuty: '20',
  eventNo: 99,
  eventRole: 'P',
  eventNickname: '길동',
}

describe('useGroupInviteMember', () => {
  beforeEach(() => jest.clearAllMocks())

  it('성공 시 페이로드를 매핑해 초대하고, 그룹 쿼리 무효화·성공 alert·onSuccess 후 true 를 반환한다', async () => {
    mockInsertInviteUser.mockResolvedValue(undefined)
    const onSuccess = jest.fn()

    const { result } = renderHook(() => useGroupInviteMember({ orgnzNo: 1 }, onSuccess), {
      wrapper: createWrapper(),
    })

    const returnValue = await result.current.handleInvite(baseValues)

    // React Query v5 는 mutationFn 에 (variables, context) 를 넘기므로 첫 번째 인자만 검증
    expect(mockInsertInviteUser.mock.calls[0][0]).toEqual({
      email: 'invitee@example.com',
      userName: '홍길동',
      mobileNo: '01012345678',
      userRole: 'A',
      orgnzNo: 5, // values.orgnzNo 우선
      officePosition: '10',
      officeDuty: '20',
      eventNo: 99,
      eventRole: 'P',
      eventNickname: '길동',
    })
    expect(mockInvalidateGroupQueries).toHaveBeenCalledTimes(1)
    expect(mockAlertSuccess).toHaveBeenCalledWith('구성원 초대가 완료되었습니다.')
    expect(onSuccess).toHaveBeenCalledWith({ success: true })
    expect(returnValue).toBe(true)
  })

  it('행사 선택 시 eventNickname 미입력이면 eventNickname 을 빈값으로 전송하고(서버 폴백) eventRole 은 항상 전송한다', async () => {
    mockInsertInviteUser.mockResolvedValue(undefined)

    const { result } = renderHook(() => useGroupInviteMember({ orgnzNo: 1 }), {
      wrapper: createWrapper(),
    })

    await result.current.handleInvite({ ...baseValues, eventNickname: '' })

    const payload = mockInsertInviteUser.mock.calls[0][0]
    expect(payload.eventNo).toBe(99)
    expect(payload.eventRole).toBe('P')
    // FE 폴백 제거 — 빈값 전송, 서버가 구성원명으로 폴백 처리
    expect(payload.eventNickname).toBe('')
  })

  it('orgnzNo 미입력 시 context.orgnzNo 로 폴백하고, 행사 필드 없으면 event 페이로드를 생략한다', async () => {
    mockInsertInviteUser.mockResolvedValue(undefined)

    const { result } = renderHook(() => useGroupInviteMember({ orgnzNo: 7 }), {
      wrapper: createWrapper(),
    })

    await result.current.handleInvite({
      ...baseValues,
      orgnzNo: '',
      eventNo: undefined,
      eventRole: undefined,
      eventNickname: undefined,
    })

    const payload = mockInsertInviteUser.mock.calls[0][0]
    expect(payload.orgnzNo).toBe(7)
    expect(payload).not.toHaveProperty('eventNo')
    expect(payload).not.toHaveProperty('eventRole')
    expect(payload).not.toHaveProperty('eventNickname')
  })

  it('권한(userRole) 미선택 시 error alert 후 호출 없이 false 를 반환한다', async () => {
    const { result } = renderHook(() => useGroupInviteMember({ orgnzNo: 1 }), {
      wrapper: createWrapper(),
    })

    const returnValue = await result.current.handleInvite({ ...baseValues, userRole: '' })

    expect(mockAlertError).toHaveBeenCalledWith('조직 권한을 선택해 주세요.')
    expect(mockInsertInviteUser).not.toHaveBeenCalled()
    expect(returnValue).toBe(false)
  })

  it('초대 실패 시 성공 alert·onSuccess 없이 false 를 반환한다 (에러 alert 는 전역 핸들러 위임)', async () => {
    mockInsertInviteUser.mockRejectedValue(new Error('fail'))
    const onSuccess = jest.fn()

    const { result } = renderHook(() => useGroupInviteMember({ orgnzNo: 1 }, onSuccess), {
      wrapper: createWrapper(),
    })

    const returnValue = await result.current.handleInvite(baseValues)

    expect(mockAlertSuccess).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
    expect(returnValue).toBe(false)
  })
})
