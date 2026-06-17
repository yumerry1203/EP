import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { useReagreeTermsDetails } from './useReagreeTermsDetails'
import { useTermsReagree } from './useTermsReagree'

/**
 * 재동의 화면: 상세 조회 + 체크 상태 + 필수 검증 + insertAgreeTerms 제출
 * (에러·제출 플로우는 훅에서 담당 — COMPONENT-GUIDE Rule 1-6)
 *
 * 주의: termsRows는 조회 훅에서 매 렌더 새 배열 참조가 될 수 있음.
 * useEffect([termsRows])로 초기화하면 클릭 직후 매번 false로 리셋되어 체크가 안 되는 것처럼 보임.
 * → termsNo 목록 시그니처가 바뀔 때만 초기화.
 */
export const useTermsReagreeForm = () => {
  const query = useReagreeTermsDetails()
  const { handleAgree, isPending: isAgreePending } = useTermsReagree()
  const { alert } = useAlert()

  const [checkedByTermsNo, setCheckedByTermsNo] = useState<Record<number, boolean>>({})

  const { termsRows } = query
  const termsListSignatureRef = useRef<string>('')

  useEffect(() => {
    if (!termsRows?.length) return
    const signature = termsRows
      .map((t) => t.termsNo)
      .slice()
      .sort((a, b) => a - b)
      .join(',')
    if (signature === termsListSignatureRef.current) return
    termsListSignatureRef.current = signature
    setCheckedByTermsNo(Object.fromEntries(termsRows.map((t) => [t.termsNo, false])))
  }, [termsRows])

  const allRequiredChecked = useMemo(() => {
    if (!termsRows?.length) return false
    return termsRows
      .filter((t) => t.requiredYn === 'Y')
      .every((t) => checkedByTermsNo[t.termsNo] === true)
  }, [termsRows, checkedByTermsNo])

  const setTermChecked = useCallback((termsNo: number, value: boolean) => {
    setCheckedByTermsNo((prev) => ({ ...prev, [termsNo]: value }))
  }, [])

  // 전체 동의 — 재동의 대상 전 약관을 한 번에 체크/해제
  const setAllChecked = useCallback(
    (value: boolean) => {
      if (!termsRows?.length) return
      setCheckedByTermsNo(Object.fromEntries(termsRows.map((t) => [t.termsNo, value])))
    },
    [termsRows]
  )

  const handleSubmit = useCallback(async () => {
    if (!termsRows?.length) return

    const missingRequired = termsRows.filter(
      (t) => t.requiredYn === 'Y' && !checkedByTermsNo[t.termsNo]
    )
    if (missingRequired.length > 0) {
      await alert.error(MSG.auth.allTermsRequired)
      return
    }

    const selectedTerms = termsRows
      .filter((t) => checkedByTermsNo[t.termsNo])
      .map((t) => ({ termsNo: t.termsNo, version: t.version }))

    if (selectedTerms.length === 0) {
      await alert.error(MSG.auth.selectTermsToAgree)
      return
    }

    await handleAgree(selectedTerms)
  }, [termsRows, checkedByTermsNo, handleAgree, alert])

  return {
    ...query,
    checkedByTermsNo,
    setTermChecked,
    setAllChecked,
    allRequiredChecked,
    handleSubmit,
    isAgreePending,
  }
}
