/**
 * useEventRoomConfirmAssignment — 배정 확정 mutation 검증
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomConfirmAssignment } from '@/features/event/room/confirm-assign/useEventRoomConfirmAssignment'

const mockUpdateConfirmEventRoomAssignment = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  updateConfirmEventRoomAssignment: (...args: unknown[]) =>
    mockUpdateConfirmEventRoomAssignment(...args),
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

describe('useEventRoomConfirmAssignment', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockUpdateConfirmEventRoomAssignment.mockResolvedValue(undefined)
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
  })

  it('eventRoomStayNo가 유효하면 API를 호출하고 쿼리를 무효화한다', async () => {
    const { result } = renderHook(
      () => useEventRoomConfirmAssignment(null, 55, null),
      { wrapper: createWrapper() },
    )

    await result.current.confirmAssignment()

    await waitFor(() => {
      expect(mockUpdateConfirmEventRoomAssignment).toHaveBeenCalledWith({ eventRoomStayNo: 55 })
      expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
    })
  })

  it('eventRoomStayNo가 null이면 API를 호출하지 않는다', async () => {
    const { result } = renderHook(
      () => useEventRoomConfirmAssignment(null, null, null),
      { wrapper: createWrapper() },
    )

    await result.current.confirmAssignment()
    expect(mockUpdateConfirmEventRoomAssignment).not.toHaveBeenCalled()
  })

  it('isPending 초기값은 false다', () => {
    const { result } = renderHook(
      () => useEventRoomConfirmAssignment(null, 55, null),
      { wrapper: createWrapper() },
    )

    expect(result.current.isPending).toBe(false)
  })
})
