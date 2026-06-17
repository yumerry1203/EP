import { QueryClientProvider } from '@tanstack/react-query'
import { lazy, Suspense } from 'react'

import { env } from '@/shared/config/env'
import { queryClient } from '@/shared/config/query-client'
const ReactQueryDevtools = lazy(() =>
  import('@tanstack/react-query-devtools').then((mod) => ({
    default: mod.ReactQueryDevtools,
  }))
)

interface QueryProviderProps {
  children: React.ReactNode
}

/**
 * React Query 프로바이더
 */
export const QueryProvider = ({ children }: QueryProviderProps) => {
  return (
    <QueryClientProvider client={queryClient}>
      {children}
      {env.DEV && (
        <Suspense fallback={null}>
          <ReactQueryDevtools initialIsOpen={false} />
        </Suspense>
      )}
    </QueryClientProvider>
  )
}
QueryProvider.displayName = "QueryProvider"
