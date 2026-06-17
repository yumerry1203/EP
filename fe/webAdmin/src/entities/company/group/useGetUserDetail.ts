import { getUserDetail } from '@repo/api/user-manage'
import { useQuery } from '@tanstack/react-query'

export const COMPANY_MEMBER_DETAIL_QUERY_KEY = ['company', 'member', 'detail'] as const

export const memberDetailQueryKey = (userClientNo: number | undefined) =>
  [...COMPANY_MEMBER_DETAIL_QUERY_KEY, userClientNo] as const

/**
 * POST /user/manage/getUserDetail — 구성원 단건 상세 조회
 * 정보수정 팝업 오픈 시에만 enabled 로 호출한다 (마스킹 해제 후 invalidate 시 폼 동기화).
 */
export const useGetUserDetail = (userClientNo: number | undefined, enabled = false) => {
  return useQuery({
    queryKey: memberDetailQueryKey(userClientNo),
    queryFn: () => {
      if (!userClientNo) return Promise.reject(new Error('구성원 정보가 없습니다.'))
      return getUserDetail({ userClientNo })
    },
    enabled: enabled && !!userClientNo,
  })
}
