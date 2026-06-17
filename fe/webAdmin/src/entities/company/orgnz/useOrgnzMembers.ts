import { getOrgnzMemberList } from '@repo/api/orgnz'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
export const ORGNZ_MEMBERS_QUERY_KEY = ['orgnz', 'members'] as const

export type UseOrgnzMembersParams = {
  pageNum?: number
  pageSize?: number
}

export const useOrgnzMembers = (
  orgnzNo: number | null | undefined,
  params: UseOrgnzMembersParams = {},
) => {
  const pageNum = params.pageNum ?? 1
  const pageSize = params.pageSize ?? 100

  return useQuery({
    queryKey: [...ORGNZ_MEMBERS_QUERY_KEY, orgnzNo, pageNum, pageSize],
    queryFn: () => {
      if (orgnzNo == null || orgnzNo <= 0) return Promise.reject(new Error('조직 정보가 없습니다.'))
      return getOrgnzMemberList(orgnzNo, { pageNum, pageSize })
    },
    enabled: orgnzNo != null && orgnzNo > 0,
    placeholderData: keepPreviousData,
  })
}
