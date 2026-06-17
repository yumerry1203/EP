import { Checkbox } from '@/shared/ui/checkbox'
import { FieldLabel } from '@/shared/ui/field'

interface TermsAgreeItemCardProps {
  /** 체크박스·라벨 연결용 id (소비처에서 termsNo 등으로 고유 생성) */
  id: string
  /** 표시 라벨 (필수 약관은 '[필수] 약관명' 형태로 소비처에서 조립) */
  label: string
  /** 전문 보유 여부 (true 일 때만 '전문보기' 노출) */
  hasContent: boolean
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  onViewContent?: () => void
}

/**
 * 약관 동의 단일 항목 행 (체크박스 + 라벨 + 전문보기 버튼).
 * 데이터 모양에 의존하지 않도록 중립 props 만 받는다 — 회원가입(SignupTermsItem)·
 * 약관 재동의(ReagreeTermRow)가 각자 자신의 DTO 를 id/label 로 매핑해 사용한다.
 */
export const TermsAgreeItemCard = ({
  id,
  label,
  hasContent,
  checked,
  onCheckedChange,
  onViewContent,
}: TermsAgreeItemCardProps) => (
  <div className="flex items-center gap-3">
    <Checkbox id={id} checked={checked} onCheckedChange={(v) => onCheckedChange(v === true)} />
    <FieldLabel htmlFor={id} className="flex-1 text-body-5 text-gray-3">
      {label}
    </FieldLabel>
    {hasContent && (
      <button
        type="button"
        onClick={onViewContent}
        className="shrink-0 text-body-4 text-gray-2 underline"
      >
        전문보기
      </button>
    )}
  </div>
)

TermsAgreeItemCard.displayName = 'TermsAgreeItemCard'
