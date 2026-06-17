import { getEventList } from '@repo/api/event'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'

import { EVENT_LIST_QUERY_STALE_MS, useGetEventList } from './useGetEventList'

jest.mock('@repo/api/event', () => ({
  getEventList: jest.fn(),
}))

const mockGetEventList = getEventList as jest.MockedFunction<typeof getEventList>

const searchParams = { pageNum: 1, pageSize: 10, searchList: [] }

describe('useGetEventList', () => {
  let queryClient: QueryClient

  const wrapper = ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )

  beforeEach(() => {
    queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false, gcTime: Infinity, staleTime: 0 } },
    })
    mockGetEventList.mockReset()
    mockGetEventList.mockResolvedValue({ list: [], totalCount: 0 })
  })

  it('staleTime 으로 동일 clientNo·params 재마운트 시 재fetch 를 억제한다', async () => {
    const { result, unmount } = renderHook(
      () => useGetEventList(1, searchParams, true),
      { wrapper },
    )
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(mockGetEventList).toHaveBeenCalledTimes(1)

    unmount()

    const { result: result2 } = renderHook(
      () => useGetEventList(1, searchParams, true),
      { wrapper },
    )
    await waitFor(() => expect(result2.current.isSuccess).toBe(true))
    expect(mockGetEventList).toHaveBeenCalledTimes(1)
  })

  it('EVENT_LIST_QUERY_STALE_MS 는 60초', () => {
    expect(EVENT_LIST_QUERY_STALE_MS).toBe(60_000)
  })
})
