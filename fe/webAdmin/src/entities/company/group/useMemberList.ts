import { getUserList, type MemberListRequest } from '@repo/api/member'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
export const COMPANY_MEMBER_LIST_QUERY_KEY = ['company', 'member', 'list'] as const

export const useMemberList = (params: MemberListRequest, searchSeq = 0) => {
  return useQuery({
    queryKey: [...COMPANY_MEMBER_LIST_QUERY_KEY, params, searchSeq],
    queryFn: () => {
      if (!params.orgnzNo) return Promise.reject(new Error('조직 정보가 없습니다.'))
      return getUserList(params)
    },
    placeholderData: keepPreviousData,
    enabled: !!params.orgnzNo,
  })
}
