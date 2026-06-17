import { useMemo, useState } from 'react'

import { getTermsContentOverrideHtml } from '@/entities/terms/termsContentOverride'
import { TermsAgreeItemCard } from '@/entities/terms/ui/TermsAgreeItemCard'
import { TermsDetailPopup } from '@/entities/terms/ui/TermsDetailPopup'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { FieldLabel } from '@/shared/ui/field'

import type { ReagreeTermRow } from '../../types'
import { useTermsReagreeForm } from '../useTermsReagreeForm'

/**
 * 약관 재동의 화면
 * - 로그인·조직선택 응답 `reagreeTermsList` → 스토어 → getTermsDetail로 전문
 * - 회원가입 약관 동의와 동일 포맷(전체동의 + 체크박스/라벨 + 전문보기 팝업) 공유 컴포넌트 사용
 * - 항목별 체크 후 체크된 termsNo만 insertAgreeTerms
 */
export const TermsReagreeView = () => {
  const {
    termsRows,
    isPending,
    isError,
    missingPending,
    emptyPending,
    checkedByTermsNo,
    setTermChecked,
    setAllChecked,
    allRequiredChecked,
    handleSubmit,
    isAgreePending,
  } = useTermsReagreeForm()

  // 약관 전문 HTML(raw): FE 보유본(termsCode 매칭) 우선, 없으면 서버 content 폴백.
  // sanitize 는 전문보기 팝업의 TermsContent 가 담당 — 회원가입 약관 동의와 동일 데이터·렌더러.
  const termsHtmlByTermsNo = useMemo(() => {
    const map = new Map<number, string>()
    if (!termsRows) return map
    for (const t of termsRows) {
      const html =
        getTermsContentOverrideHtml(t.termsCode) ?? (t.contentYn === 'Y' ? t.content : undefined)
      if (html?.trim()) map.set(t.termsNo, html)
    }
    return map
  }, [termsRows])

  const [detailTerm, setDetailTerm] = useState<ReagreeTermRow | null>(null)

  if (missingPending) {
    return (
      <div className="flex w-full flex-col items-center">
        <p className="px-4 text-center text-body-2 text-gray-3">
          재동의할 약관 정보가 없습니다. 로그인 과정에서 안내를 받은 뒤 다시 시도해 주세요.
        </p>
      </div>
    )
  }

  if (emptyPending) {
    return (
      <div className="flex w-full flex-col items-center">
        <p className="text-center text-body-2 text-gray-3">재동의가 필요한 약관이 없습니다.</p>
      </div>
    )
  }

  if (isPending) {
    return (
      <div className="flex w-full flex-col items-center gap-4">
        <div className="h-2 w-full animate-pulse rounded bg-disabled" />
        <div className="h-2 w-full animate-pulse rounded bg-disabled" />
      </div>
    )
  }

  if (isError || !termsRows) {
    return (
      <div className="flex w-full flex-col items-center">
        <p className="text-body-2 text-gray-3">약관 정보를 불러오는데 실패했습니다.</p>
      </div>
    )
  }

  const allChecked =
    termsRows.length > 0 && termsRows.every((t) => checkedByTermsNo[t.termsNo] === true)

  return (
    <div className="flex w-full flex-col items-center">
      <div className="mt-10 flex w-full flex-col gap-6">
        <div>
          <div className="flex h-14 items-center gap-3 rounded-md bg-disabled px-6">
            <Checkbox
              id="terms-reagree-all"
              checked={allChecked}
              onCheckedChange={(v) => setAllChecked(v === true)}
            />
            <FieldLabel htmlFor="terms-reagree-all" className="text-body-5">
              전체 동의합니다.
            </FieldLabel>
          </div>

          <div className="mt-6 flex flex-col gap-6 px-6">
            {termsRows.map((term) => (
              <TermsAgreeItemCard
                key={term.termsNo}
                id={`terms-reagree-${term.termsNo}`}
                label={term.requiredYn === 'Y' ? `[필수] ${term.termsName}` : term.termsName}
                hasContent={termsHtmlByTermsNo.has(term.termsNo)}
                checked={checkedByTermsNo[term.termsNo] === true}
                onCheckedChange={(v) => setTermChecked(term.termsNo, v)}
                onViewContent={() => setDetailTerm(term)}
              />
            ))}
          </div>
        </div>

        <Button
          type="button"
          variant="default"
          size="lg"
          className="w-full"
          disabled={!allRequiredChecked || isAgreePending}
          onClick={() => void handleSubmit()}
        >
          선택한 약관에 동의하고 계속하기
        </Button>
      </div>

      <TermsDetailPopup
        open={detailTerm !== null}
        onClose={() => setDetailTerm(null)}
        title={detailTerm?.termsName ?? ''}
        contentHtml={detailTerm ? (termsHtmlByTermsNo.get(detailTerm.termsNo) ?? '') : ''}
        onAgree={() => {
          if (detailTerm && checkedByTermsNo[detailTerm.termsNo] !== true) {
            setTermChecked(detailTerm.termsNo, true)
          }
        }}
      />
    </div>
  )
}
TermsReagreeView.displayName = 'TermsReagreeView'
