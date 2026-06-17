import { getEventRoomAssignmentList } from '@repo/api/event-room'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'

import { EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS } from './eventRoomQueryOptions'
import { useGetEventRoomPreAssignedParticipants } from './useGetEventRoomPreAssignedParticipants'

jest.mock('@repo/api/event-room', () => ({
  getEventRoomAssignmentList: jest.fn(),
}))

const mockGetList = getEventRoomAssignmentList as jest.MockedFunction<
  typeof getEventRoomAssignmentList
>

const params = {
  eventCode: 'EVT_1',
  stayDate: '20260601',
  eventRoomNo: 10,
  enabled: true,
} as const

describe('useGetEventRoomPreAssignedParticipants', () => {
  let queryClient: QueryClient

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: 0 } },
    })
    mockGetList.mockReset()
    mockGetList.mockResolvedValue({
      list: [],
      totalCount: 0,
      pageNum: 1,
      pageSize: 200,
    })
  })

  it('staleTime 으로 모달 재마운트 시 동일 키 재fetch 를 억제한다', async () => {
    const { result, unmount } = renderHook(
      () => useGetEventRoomPreAssignedParticipants(params),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mockGetList).toHaveBeenCalledTimes(1)

    unmount()

    const { result: result2 } = renderHook(
      () => useGetEventRoomPreAssignedParticipants(params),
      { wrapper },
    )
    await waitFor(() => expect(result2.current.isSuccess).toBe(true))
    expect(mockGetList).toHaveBeenCalledTimes(1)
  })

  it('EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS 는 60초', () => {
    expect(EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS).toBe(60_000)
  })
})
