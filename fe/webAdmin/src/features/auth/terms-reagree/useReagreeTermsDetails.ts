import { getTermsDetail } from '@repo/api/terms'
import { useQueries } from '@tanstack/react-query'

import { useAuthStore } from '@/entities/auth/store'
import { TERMS_DETAIL_QUERY_KEY } from '@/entities/terms/useGetTermsDetail'

import type { ReagreeTermRow } from '../types'

/**
 * 재동의 화면용 약관 전문 로드
 * - 목록·식별: 로그인 응답 `reagreeTermsList` (스토어 `pendingReagreeTermsList`)
 * - 전문: POST .../terms/getTermsDetail (항목별)
 */
export const useReagreeTermsDetails = () => {
  const pending = useAuthStore((s) => s.pendingReagreeTermsList)
  const termsNos = pending?.map((t) => t.termsNo) ?? []

  const results = useQueries({
    queries: termsNos.map((termsNo) => ({
      queryKey: TERMS_DETAIL_QUERY_KEY(termsNo),
      queryFn: () => getTermsDetail(termsNo),
      // termsNos가 빈 배열이면 map이 실행되지 않아 쿼리 자체가 없으므로 enabled 조건 불필요
    })),
  })

  const isPending = termsNos.length > 0 && results.some((r) => r.isPending)
  const isError = results.some((r) => r.isError)
  const hasAllData =
    termsNos.length > 0 &&
    results.length === termsNos.length &&
    results.every((r) => r.data !== undefined)

  const termsRows: ReagreeTermRow[] | null =
    pending &&
    pending.length > 0 &&
    hasAllData &&
    !isError
      ? pending.map((p, i) => ({ ...p, ...results[i].data! }))
      : null

  return {
    pending,
    termsRows,
    isPending,
    isError,
    missingPending: pending == null,
    emptyPending: pending !== null && pending.length === 0,
  }
}
