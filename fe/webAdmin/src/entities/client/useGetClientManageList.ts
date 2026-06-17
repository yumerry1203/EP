import { getClientList, type GetClientListRequest } from '@repo/api/client-manage'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

type GetClientListParams = GetClientListRequest

export const CLIENT_MANAGE_LIST_QUERY_KEY = (params?: GetClientListParams) =>
  ['clientManage', 'list', params ?? {}] as const

/**
 * 회사 목록 조회
 * POST /client/getClientList
 */
export const useGetClientManageList = (params: GetClientListParams = {}) => {
  return useQuery({
    queryKey: CLIENT_MANAGE_LIST_QUERY_KEY(params),
    queryFn: () => getClientList(params),
    placeholderData: keepPreviousData,
  })
}
