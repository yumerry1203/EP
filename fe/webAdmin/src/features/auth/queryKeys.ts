import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'

export const authKeys = {
  all: ['auth'] as const,
} as const

export const useInvalidateAuth = () => {
  const qc = useQueryClient()
  return useCallback(() => qc.invalidateQueries({ queryKey: ME_QUERY_KEY }), [qc])
}
