import { TermsContent } from '@/entities/terms/ui/TermsContent'
import { Popup } from '@/shared/ui/popup'

interface TermsDetailPopupProps {
  open: boolean
  onClose: () => void
  title: string
  /** 약관 전문 HTML (raw — TermsContent 내부에서 sanitize) */
  contentHtml: string
  onAgree?: () => void
}

/**
 * 약관 전문 보기 팝업 (회원가입 약관 동의 · 약관 재동의 공용)
 * 확인 버튼('동의') 클릭 시 onAgree 후 닫힘.
 */
export const TermsDetailPopup = ({
  open,
  onClose,
  title,
  contentHtml,
  onAgree,
}: TermsDetailPopupProps) => {
  const handleConfirm = () => {
    onAgree?.()
    onClose()
  }

  return (
    <Popup
      open={open}
      onOpenChange={(isOpen) => {
        if (!isOpen) onClose()
      }}
      title={title}
      hideCancel
      confirmText="동의"
      onConfirm={handleConfirm}
      size="md"
    >
      <TermsContent html={contentHtml} />
    </Popup>
  )
}

TermsDetailPopup.displayName = 'TermsDetailPopup'
