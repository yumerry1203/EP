import { useCallback, useEffect, useMemo, useRef, useState } from 'react'

import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

import { useReagreeTermsDetails } from './useReagreeTermsDetails'
import { useTermsReagree } from './useTermsReagree'

/**
 * 약관 재동의 화면용 폼 훅
 * - 약관 전문 로드 + 체크 상태 관리 + 필수 검증 + insertAgreeTerms 제출
 * - webAdmin `useTermsReagreeForm` 과 동일 로직, RN alert/toast 로 어댑트
 *
 * 주의: `termsRows` 는 매 렌더 새 배열 참조가 될 수 있으므로,
 *   `termsNo` 시그니처가 바뀔 때만 체크 상태 초기화.
 */
export const useTermsReagreeForm = () => {
  const query = useReagreeTermsDetails()
  const { mutateAsync: reagree, isPending: isAgreePending } = useTermsReagree()
  const { termsRows } = query

  const [checkedByTermsNo, setCheckedByTermsNo] = useState<Record<number, boolean>>({})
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

  const handleSubmit = useCallback(async () => {
    if (!termsRows?.length) return

    const missingRequired = termsRows.filter(
      (t) => t.requiredYn === 'Y' && !checkedByTermsNo[t.termsNo]
    )
    if (missingRequired.length > 0) {
      useToastStore.getState().error(MSG.termsReagree.requiredNotAllAgreed)
      return
    }

    const selectedTerms = termsRows
      .filter((t) => checkedByTermsNo[t.termsNo])
      .map((t) => ({ termsNo: t.termsNo, version: t.version }))

    if (selectedTerms.length === 0) {
      useToastStore.getState().error(MSG.termsReagree.noneSelected)
      return
    }

    await reagree(selectedTerms)
  }, [termsRows, checkedByTermsNo, reagree])

  return {
    ...query,
    checkedByTermsNo,
    setTermChecked,
    allRequiredChecked,
    handleSubmit,
    isAgreePending,
  }
}
