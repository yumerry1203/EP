/**
 * 약관 본문 HTML → WebView 주입 전 정제 (Stored XSS 방어 1층).
 *
 * RN 은 DOM 이 없어 webAdmin 의 DOMPurify(`sanitizeTermsHtml`)를 쓸 수 없다.
 * 대신 ① 이 함수(실행 가능 요소·핸들러 제거) ② WebView CSP `default-src 'none'`
 * (TermsHtmlView — 엔진 레벨 스크립트 차단 백스톱) ③ http(s) 네비게이션 차단
 * 3중 방어로 동일 보장을 수렴한다. 약관 콘텐츠는 텍스트·표 구조만 사용하므로
 * 실행 표면(script·iframe·이벤트 핸들러·javascript: URL) 제거가 표시에 영향 없다.
 */

/** 내용 자체가 실행 표면인 요소 — 여는/닫는 태그와 내용 전체 제거 */
const EXECUTABLE_BLOCK_RE =
  /<(script|style|iframe|object|embed|form|svg|math)\b[\s\S]*?(<\/\1\s*>|$)/gi

/** 단독 태그로 위험한 요소 — 태그만 제거 */
const DANGEROUS_TAG_RE = /<\/?(link|meta|base)\b[^>]*>/gi

/** 인라인 이벤트 핸들러 속성 (onerror= onclick= … 따옴표/무따옴표 모두) */
const EVENT_HANDLER_ATTR_RE = /\son\w+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi

/** javascript:·vbscript:·data:text/html URL 스킴 (href/src 값) */
const DANGEROUS_URL_RE =
  /\s(href|src)\s*=\s*("(?:\s*(?:javascript|vbscript|data:\s*text\/html)[^"]*)"|'(?:\s*(?:javascript|vbscript|data:\s*text\/html)[^']*)'|(?:javascript|vbscript)[^\s>]*)/gi

export const sanitizeTermsWebViewHtml = (html: string | null | undefined): string => {
  if (!html?.trim()) return ''
  let out = html
  // 패스 1회로 안 잡히는 중첩 케이스(<scr<script>ipt>) 방어 — 변화 없을 때까지 반복
  let prev = ''
  while (prev !== out) {
    prev = out
    out = out
      .replace(EXECUTABLE_BLOCK_RE, '')
      .replace(DANGEROUS_TAG_RE, '')
      .replace(EVENT_HANDLER_ATTR_RE, '')
      .replace(DANGEROUS_URL_RE, ' $1=""')
  }
  return out
}
