import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook } from '@testing-library/react'
import React from 'react'

import { useFreshOnRouteEnter } from './useFreshOnRouteEnter'

const TEST_KEY_A = ['testA'] as const
const TEST_KEY_B = ['testB'] as const

const makeWrapper = (client: QueryClient) =>
  function Wrapper({ children }: { children: React.ReactNode }) {
    return <QueryClientProvider client={client}>{children}</QueryClientProvider>
  }

describe('useFreshOnRouteEnter', () => {
  it('mount 시 등록된 prefix 의 캐시가 폐기된다', () => {
    const client = new QueryClient()
    client.setQueryData([...TEST_KEY_A, 1], { v: 1 })
    client.setQueryData([...TEST_KEY_B, 1], { v: 2 })

    expect(client.getQueryData([...TEST_KEY_A, 1])).toEqual({ v: 1 })

    renderHook(() => useFreshOnRouteEnter([TEST_KEY_A, TEST_KEY_B]), {
      wrapper: makeWrapper(client),
    })

    expect(client.getQueryData([...TEST_KEY_A, 1])).toBeUndefined()
    expect(client.getQueryData([...TEST_KEY_B, 1])).toBeUndefined()
  })

  it('rerender 시 removeQueries 가 재실행되지 않는다 (mount 1회 보장)', () => {
    const client = new QueryClient()
    client.setQueryData([...TEST_KEY_A, 1], { v: 1 })

    const { rerender } = renderHook(
      ({ keys }: { keys: readonly (readonly unknown[])[] }) => useFreshOnRouteEnter(keys),
      {
        wrapper: makeWrapper(client),
        initialProps: { keys: [TEST_KEY_A] },
      },
    )

    expect(client.getQueryData([...TEST_KEY_A, 1])).toBeUndefined()
    client.setQueryData([...TEST_KEY_A, 1], { v: 99 })
    rerender({ keys: [TEST_KEY_A] })
    expect(client.getQueryData([...TEST_KEY_A, 1])).toEqual({ v: 99 })
  })
})
