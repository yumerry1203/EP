import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'

export const MY_INFO_QUERY_KEY = ['mypage', 'myInfo'] as const

export const mypageKeys = {
  all: ['mypage'] as const,
  myInfo: () => MY_INFO_QUERY_KEY,
} as const

export const useInvalidateMypage = () => {
  const qc = useQueryClient()
  return useCallback(
    () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        qc.invalidateQueries({ queryKey: MY_INFO_QUERY_KEY }),
      ]),
    [qc],
  )
}
