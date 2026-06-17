import DOMPurify from 'dompurify'

/**
 * 약관 전문 HTML → sanitize 된 단일 HTML 문자열.
 * 장·조·리스트·표·콜아웃 구조를 보존해 통째로 렌더(`.terms-content` prose 스타일, index.css)할 때 사용한다.
 * `TermsContent` 컴포넌트가 이 함수로 정제 후 `dangerouslySetInnerHTML` 렌더 — 주입 안전 일원화.
 */
export const sanitizeTermsHtml = (html: string | null | undefined): string =>
  html?.trim() ? DOMPurify.sanitize(html) : ''
