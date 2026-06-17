/**
 * useEventRoomAutoAssignment — 자동 배정 mutation 검증
 * - eventRoomStayNo null → throw (API 미호출)
 * - 정상 → insertEventRoomAutoAssignment({ eventRoomStayNo }) 호출 + invalidate
 */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { useEventRoomAutoAssignment } from '@/features/event/room/auto-assign/useEventRoomAutoAssignment'

const mockInsertEventRoomAutoAssignment = jest.fn()

jest.mock('@repo/api/event-room', () => ({
  insertEventRoomAutoAssignment: (...args: unknown[]) =>
    mockInsertEventRoomAutoAssignment(...args),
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

describe('useEventRoomAutoAssignment', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockInsertEventRoomAutoAssignment.mockResolvedValue(undefined)
    mockInvalidateRoomAssignmentDomainQueries.mockResolvedValue(undefined)
  })

  it('eventRoomStayNo가 유효하면 API를 호출하고 쿼리를 무효화한다', async () => {
    const { result } = renderHook(
      () => useEventRoomAutoAssignment(null, 42, null),
      { wrapper: createWrapper() },
    )

    await result.current.runAutoAssignment()

    await waitFor(() => {
      expect(mockInsertEventRoomAutoAssignment).toHaveBeenCalledWith({ eventRoomStayNo: 42 })
      expect(mockInvalidateRoomAssignmentDomainQueries).toHaveBeenCalled()
    })
  })

  it('eventRoomStayNo가 null이면 API를 호출하지 않는다', async () => {
    const { result } = renderHook(
      () => useEventRoomAutoAssignment(null, null, null),
      { wrapper: createWrapper() },
    )

    await result.current.runAutoAssignment()
    expect(mockInsertEventRoomAutoAssignment).not.toHaveBeenCalled()
  })

  it('isPending 초기값은 false다', () => {
    const { result } = renderHook(
      () => useEventRoomAutoAssignment(null, 42, null),
      { wrapper: createWrapper() },
    )

    expect(result.current.isPending).toBe(false)
  })
})
