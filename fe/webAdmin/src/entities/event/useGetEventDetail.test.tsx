import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import React from 'react'

import { useGetEventDetail } from './useGetEventDetail'

jest.mock('@repo/api/event', () => ({
  getEvent: jest.fn(async ({ eventCode }: { eventCode: string }) => ({
    eventCode,
    eventTitle: 'Mock 행사',
    progressStatus: 'IP',
    startDate: '20260301',
    endDate: '20260303',
    eventLocation: '서울',
    uniformCollectYn: 'Y',
    placeLatitude: 0,
    placeLongitude: 0,
    placeId: null,
    eventDescription: null,
    staffContactList: [],
  })),
}))

const wrapper = ({ children }: { children: React.ReactNode }) => {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: 0, staleTime: 0 } },
  })
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>
}

describe('useGetEventDetail', () => {
  it.each([null, undefined, ''])('eventCode 가 %p 이면 fetch 하지 않는다 (enabled gate)', (input) => {
    const { result } = renderHook(() => useGetEventDetail(input as string | null | undefined), { wrapper })
    expect(result.current.fetchStatus).toBe('idle')
    expect(result.current.data).toBeUndefined()
  })

  it('eventCode 가 있으면 detail 을 반환한다', async () => {
    const { result } = renderHook(() => useGetEventDetail('EVT_001'), { wrapper })
    await waitFor(() => expect(result.current.isSuccess).toBe(true))
    expect(result.current.data?.eventCode).toBe('EVT_001')
    expect(result.current.data?.uniformCollectYn).toBe('Y')
  })
})
