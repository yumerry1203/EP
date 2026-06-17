import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { CLIENT_MANAGE_DETAIL_QUERY_KEY } from '@/entities/client/useGetClientManage'
import { CLIENT_MANAGE_LIST_QUERY_KEY } from '@/entities/client/useGetClientManageList'

export const clientKeys = {
  all: ['clientManage'] as const,
  detail: (clientNo: number | undefined) => CLIENT_MANAGE_DETAIL_QUERY_KEY(clientNo),
  list: () => CLIENT_MANAGE_LIST_QUERY_KEY(),
} as const

export const useInvalidateClient = () => {
  const qc = useQueryClient()
  return useCallback(
    () => qc.invalidateQueries({ queryKey: clientKeys.all }),
    [qc],
  )
}
