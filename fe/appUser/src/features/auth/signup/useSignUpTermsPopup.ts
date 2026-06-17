import type { SignupTermsItem } from '@repo/api/signup'
import { getTermsList as getSignupTermsList } from '@repo/api/signup'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { getApiErrorMessage } from '@/shared/config/api'
import { useToastStore } from '@/shared/stores/toastStore'

import { useSignupStore } from '../signupStore'

/**
 * 회원가입 약관동의 팝업 로직 훅
 * - 약관 목록 로드, 체크 상태, 상세 보기, 확인 처리
 */
export const useSignUpTermsPopup = (
  open: boolean,
  onConfirm: () => void | Promise<void>,
  onOpenChange: (open: boolean) => void
) => {
  const setTermsAgreeList = useSignupStore((s) => s.setTermsAgreeList)

  // 약관 목록 (서버 로드)
  const [termsList, setTermsList] = useState<SignupTermsItem[]>([])
  const [isLoadingTerms, setIsLoadingTerms] = useState(false)

  // 체크 상태: termsNo Set
  const [checkedSet, setCheckedSet] = useState<Set<number>>(new Set())

  // 약관 상세 팝업
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailTitle, setDetailTitle] = useState('')
  const [detailContent, setDetailContent] = useState('')

  // 약관 목록 로드
  useEffect(() => {
    if (!open) return

    let cancelled = false
    const load = async () => {
      setIsLoadingTerms(true)
      try {
        const res = await getSignupTermsList()
        if (!cancelled) {
          setTermsList(res.termsList)
          setCheckedSet(new Set())
        }
      } catch (error) {
        if (!cancelled) {
          const message = getApiErrorMessage(error, '')
          if (message) useToastStore.getState().error(message)
        }
      } finally {
        if (!cancelled) setIsLoadingTerms(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [open])

  const requiredTermsNos = useMemo(
    () => new Set(termsList.filter((t) => t.requiredYn === 'Y').map((t) => t.termsNo)),
    [termsList]
  )

  const allChecked = termsList.length > 0 && termsList.every((t) => checkedSet.has(t.termsNo))
  const allRequiredChecked =
    termsList.length > 0 && [...requiredTermsNos].every((no) => checkedSet.has(no))

  const handleAgreeAllChange = useCallback(
    (checked: boolean) => {
      if (checked) {
        setCheckedSet(new Set(termsList.map((t) => t.termsNo)))
      } else {
        setCheckedSet(new Set())
      }
    },
    [termsList]
  )

  const handleItemChange = useCallback((termsNo: number, checked: boolean) => {
    setCheckedSet((prev) => {
      const next = new Set(prev)
      if (checked) {
        next.add(termsNo)
      } else {
        next.delete(termsNo)
      }
      return next
    })
  }, [])

  const handleViewDetail = useCallback((item: SignupTermsItem) => {
    setDetailTitle(item.termsName)
    setDetailContent(item.content ?? '')
    setDetailOpen(true)
  }, [])

  const handleConfirm = useCallback(
    async (isSubmitting: boolean) => {
      if (!allRequiredChecked || isSubmitting) return
      setTermsAgreeList(
        termsList
          .filter((t) => checkedSet.has(t.termsNo))
          .map((t) => ({ termsNo: t.termsNo, version: t.version }))
      )
      await onConfirm()
      onOpenChange(false)
    },
    [allRequiredChecked, termsList, checkedSet, setTermsAgreeList, onConfirm, onOpenChange]
  )

  return {
    termsList,
    isLoadingTerms,
    checkedSet,
    allChecked,
    allRequiredChecked,
    handleAgreeAllChange,
    handleItemChange,
    handleViewDetail,
    handleConfirm,
    detailOpen,
    setDetailOpen,
    detailTitle,
    detailContent,
  }
}
