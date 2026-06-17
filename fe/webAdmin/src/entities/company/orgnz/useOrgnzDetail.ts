import { getOrgnz } from '@repo/api/orgnz'
import { keepPreviousData,useQuery } from '@tanstack/react-query'
export const ORGNZ_DETAIL_QUERY_KEY = ['orgnz', 'detail'] as const

export const useOrgnzDetail = (orgnzNo: number | null | undefined) => {
  return useQuery({
    queryKey: [...ORGNZ_DETAIL_QUERY_KEY, orgnzNo],
    queryFn: () => {
      if (orgnzNo == null || orgnzNo <= 0) return Promise.reject(new Error('조직 정보가 없습니다.'))
      return getOrgnz(orgnzNo)
    },
    enabled: orgnzNo != null && orgnzNo > 0,
    placeholderData: keepPreviousData,
  })
}
