import { getOrgnzList, type GetOrgnzListRequest } from '@repo/api/orgnz'
import { keepPreviousData,useQuery } from '@tanstack/react-query'
export const GROUP_LIST_QUERY_KEY = ['group', 'list'] as const

/**
 * 조직 목록 조회 React Query 훅
 * POST /orgnz/manage/getOrgnzList
 */
export const useGroupList = (params: GetOrgnzListRequest = {}) => {
  return useQuery({
    queryKey: [...GROUP_LIST_QUERY_KEY, params],
    queryFn: () => getOrgnzList(params),
    placeholderData: keepPreviousData,
  })
}
