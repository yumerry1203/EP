import { getOrgnz } from '@repo/api/orgnz'
import { useQuery } from '@tanstack/react-query'
export const GROUP_DETAIL_QUERY_KEY = ['group', 'detail'] as const

/**
 * 조직 단건 조회 (상세 페이지용)
 * POST /orgnz/manage/getOrgnz
 */
export const useGroupDetail = (orgnzNo: number | undefined) => {
  return useQuery({
    queryKey: [...GROUP_DETAIL_QUERY_KEY, orgnzNo],
    queryFn: () => {
      if (orgnzNo == null) return Promise.reject(new Error('조직 정보가 없습니다.'))
      return getOrgnz(orgnzNo)
    },
    enabled: orgnzNo != null,
  })
}
