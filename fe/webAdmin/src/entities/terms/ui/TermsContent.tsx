import { sanitizeTermsHtml } from '@/entities/terms/sanitizeTermsHtml'

interface TermsContentProps {
  /** 약관 전문 HTML (서버 content 또는 FE 보유본 — raw). 내부에서 sanitize 후 렌더 */
  html: string
}

/**
 * 약관 전문 HTML 을 prose 스타일(`.terms-content`, index.css)로 렌더하는 읽기 전용 컴포넌트.
 * sanitize 를 내부에서 강제해 주입 안전을 일원화한다.
 * (회원가입 약관 동의 팝업 · 약관 재동의 · 약관 전문 페이지 공용)
 */
export const TermsContent = ({ html }: TermsContentProps) => (
  <div
    className="terms-content"
    dangerouslySetInnerHTML={{ __html: sanitizeTermsHtml(html) }}
  />
)

TermsContent.displayName = 'TermsContent'
