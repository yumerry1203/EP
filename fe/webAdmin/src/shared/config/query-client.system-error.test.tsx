import { classifySystemError } from '@repo/api'
import { QueryCache, QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { queryClient } from '@/shared/config/query-client'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'

const wrapper = ({ children }: { children: ReactNode }) => (
  <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
)

describe('query-client system error integration', () => {
  beforeEach(() => {
    useSystemErrorStore.getState().hide()
  })

  it('프로덕션 queryClient + useQuery — 502 shape 실패 시 temporary', async () => {
    renderHook(
      () =>
        useQuery({
          queryKey: ['test', 'system-error', 'useQuery-502'],
          queryFn: () =>
            Promise.reject({
              code: 500,
              message: 'Internal Server Error',
              status: 502,
            }),
          retry: false,
        }),
      { wrapper },
    )

    await waitFor(() => {
      expect(useSystemErrorStore.getState().type).toBe('temporary')
    })
  })

  it('프로덕션 queryClient — axios 502 envelope 과 동일 shape 시 temporary', async () => {
    const query = queryClient.fetchQuery({
      queryKey: ['test', 'system-error', 'prod-502'],
      queryFn: () =>
        Promise.reject({
          code: 500,
          message: 'Internal Server Error',
          status: 502,
        }),
      retry: false,
    })

    await expect(query).rejects.toMatchObject({
      code: 500,
      status: 502,
    })
    expect(useSystemErrorStore.getState().type).toBe('temporary')
  })

  it('QueryCache onError 가 5xx 시 temporary 를 store 에 올린다', async () => {
    const queryCache = new QueryCache({
      onError: (error, query) => {
        if (query.meta?.silent) return
        const sysType = classifySystemError(error)
        if (!sysType) return
        useSystemErrorStore.getState().show(sysType, () => query.fetch())
      },
    })
    const client = new QueryClient({ queryCache })

    const query = client.fetchQuery({
      queryKey: ['test', 'system-error'],
      queryFn: () =>
        Promise.reject({ code: 500, message: 'Internal Server Error' }),
      retry: false,
      meta: { silent: false },
    })

    await expect(query).rejects.toEqual({
      code: 500,
      message: 'Internal Server Error',
    })
    expect(useSystemErrorStore.getState().type).toBe('temporary')
  })
})
