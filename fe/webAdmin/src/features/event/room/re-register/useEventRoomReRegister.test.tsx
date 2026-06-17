/**
 * useEventRoomReRegister — 객실 재등록 mutation 검증
 * - confirm 취소 → API 미호출
 * - confirm 확인 → insertInitEventRoom({ eventRoomStayNo, roomList: [] }) + invalidate + onSuccess()
 * - eventRoomStayNo null → mutationFn throw → onSuccess 미호출
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomReRegister } from '@/features/event/room/re-register/useEventRoomReRegister'

const mockAlertConfirm = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { confirm: mockAlertConfirm },
  }),
}))

const mockInsertInitEventRoom = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  insertInitEventRoom: (...args: unknown[]) => mockInsertInitEventRoom(...args),
}))

const mockInvalidateRoomAssignmentDomainQueries = jest.fn()

jest.mock('@/features/event/room/queryKeys', () => ({
  invalidateRoomAssignmentDomainQueries: (...args: unknown[]) =>
    mockInvalidateRoomAssignmentDomainQueries(...args),
}))

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('useEventRoomReRegister', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInsertInitEventRoom.mockResolvedValue(undefined)
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
  })

  it('confirm 확인 시 roomList: [] 로 API 호출·invalidate·onSuccess 콜백 실행', async () => {
    mockAlertConfirm.mockResolvedValue(true)
    const onSuccess = jest.fn()

    const { result } = renderHook(
      () => useEventRoomReRegister(null, 20, '20261201', onSuccess),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleReRegister()
    })

    expect(mockInsertInitEventRoom).toHaveBeenCalledWith({
      eventRoomStayNo: 20,
      roomList: [],
    })
    expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
    expect(onSuccess).toHaveBeenCalledTimes(1)
  })

  it('confirm 취소 시 API를 호출하지 않는다', async () => {
    mockAlertConfirm.mockResolvedValue(false)
    const onSuccess = jest.fn()

    const { result } = renderHook(
      () => useEventRoomReRegister(null, 20, '20261201', onSuccess),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleReRegister()
    })

    expect(mockInsertInitEventRoom).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })

  it('eventRoomStayNo가 null이면 API를 호출하지 않고 onSuccess를 호출하지 않는다', async () => {
    mockAlertConfirm.mockResolvedValue(true)
    const onSuccess = jest.fn()

    const { result } = renderHook(
      () => useEventRoomReRegister(null, null, '20261201', onSuccess),
      { wrapper: createWrapper() },
    )

    await act(async () => {
      await result.current.handleReRegister()
    })

    expect(mockInsertInitEventRoom).not.toHaveBeenCalled()
    expect(onSuccess).not.toHaveBeenCalled()
  })
})
