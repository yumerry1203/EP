/**
 * useEventRoomCancelAssignment — 배정 취소 mutation 검증
 * - 성공 시 invalidate 후 alert.success 호출
 * - userClientNoList + reasonText 포함 전송
 * - eventRoomStayNo null → throw (API 미호출)
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomCancelAssignment } from '@/features/event/room/cancel-assign/useEventRoomCancelAssignment'

const mockAlertSuccess = jest.fn()

jest.mock('@/shared/hooks/useAlert', () => ({
  useAlert: () => ({
    alert: { success: mockAlertSuccess },
  }),
}))

const mockDeleteEventRoomAssignment = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  deleteEventRoomAssignment: (...args: unknown[]) => mockDeleteEventRoomAssignment(...args),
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

describe('useEventRoomCancelAssignment', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockDeleteEventRoomAssignment.mockResolvedValue(undefined)
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
    mockAlertSuccess.mockResolvedValue(undefined)
  })

  it('유효한 파라미터로 API를 호출하고 invalidate + success alert를 표시한다', async () => {
    const { result } = renderHook(
      () => useEventRoomCancelAssignment(null, 10, null),
      { wrapper: createWrapper() },
    )

    await result.current.cancelAssignment({ userClientNoList: [100, 200] })

    await waitFor(() => {
      expect(mockDeleteEventRoomAssignment).toHaveBeenCalledWith({
        eventRoomStayNo: 10,
        userClientNoList: [100, 200],
        reasonText: undefined,
      })
      expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
      expect(mockAlertSuccess).toHaveBeenCalledWith('배정 취소가 완료되었습니다.')
    })
  })

  it('reasonText가 있으면 함께 전송한다', async () => {
    const { result } = renderHook(
      () => useEventRoomCancelAssignment(null, 10, null),
      { wrapper: createWrapper() },
    )

    await result.current.cancelAssignment({
      userClientNoList: [100],
      reasonText: '취소 사유',
    })

    await waitFor(() => {
      expect(mockDeleteEventRoomAssignment).toHaveBeenCalledWith(
        expect.objectContaining({ reasonText: '취소 사유' }),
      )
    })
  })

  it('eventRoomStayNo가 null이면 API를 호출하지 않는다', async () => {
    const { result } = renderHook(
      () => useEventRoomCancelAssignment(null, null, null),
      { wrapper: createWrapper() },
    )

    await result.current.cancelAssignment({ userClientNoList: [100] })
    expect(mockDeleteEventRoomAssignment).not.toHaveBeenCalled()
  })
})
