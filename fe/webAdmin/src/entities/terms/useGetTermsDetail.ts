import { getTermsDetail } from '@repo/api/terms'
import { useQuery } from '@tanstack/react-query'

/** 약관 전문 단건 조회 쿼리 키 — `POST .../terms/getTermsDetail` (`@repo/api/terms`) */
export const TERMS_DETAIL_QUERY_KEY = (termsNo: number) => ['terms', 'detail', termsNo] as const

/**
 * 약관 전문 조회 (인증 필요)
 * 재동의·기타 화면에서 항목별 전문이 필요할 때 사용. 목록·스텁은 features/auth 쪽 오케스트레이션.
 */
export const useGetTermsDetail = (termsNo: number, enabled = true) =>
  useQuery({
    queryKey: TERMS_DETAIL_QUERY_KEY(termsNo),
    queryFn: () => getTermsDetail(termsNo),
    enabled: enabled && termsNo > 0,
  })
