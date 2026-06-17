import type { TermsDetailResponse, TermsReagreeItem } from '@repo/api/terms'
import { getTermsDetail } from '@repo/api/terms'
import { useQueries } from '@tanstack/react-query'

import { useAuthFlowStore } from '@/shared/stores/authFlowStore'

/**
 * 로그인/조직선택/초대수락 응답의 `reagreeTermsList` 항목 + `getTermsDetail` 응답을 병합한 행.
 * - 메타(termsNo·termsCode·requiredYn·version): reagreeTermsList 에서
 * - 본문(content): getTermsDetail 에서 (contentYn=Y 일 때만 있음)
 */
export type ReagreeTermRow = TermsReagreeItem & TermsDetailResponse

export const TERMS_DETAIL_QUERY_KEY_BASE = ['terms', 'detail'] as const

/**
 * 재동의 화면용 약관 전문 로드
 * - 목록·식별: 로그인/조직선택/초대수락 응답 `reagreeTermsList` (스토어 `pendingReagreeTermsList`)
 * - 전문: POST .../terms/getTermsDetail (항목별 병렬 호출)
 *
 * webAdmin `features/auth/terms-reagree/useReagreeTermsDetails.ts` 와 동일 패턴.
 */
export const useReagreeTermsDetails = () => {
  const pending = useAuthFlowStore((s) => s.pendingReagreeTermsList)
  const termsNos = pending?.map((t) => t.termsNo) ?? []

  const results = useQueries({
    queries: termsNos.map((termsNo) => ({
      queryKey: [...TERMS_DETAIL_QUERY_KEY_BASE, termsNo] as const,
      queryFn: () => getTermsDetail(termsNo),
    })),
  })

  const isPending = termsNos.length > 0 && results.some((r) => r.isPending)
  const isError = results.some((r) => r.isError)
  const hasAllData =
    termsNos.length > 0 &&
    results.length === termsNos.length &&
    results.every((r) => r.data !== undefined)

  const termsRows: ReagreeTermRow[] | null =
    pending && pending.length > 0 && hasAllData && !isError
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
