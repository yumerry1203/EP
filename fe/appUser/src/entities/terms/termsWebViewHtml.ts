/**
 * 약관 WebView 문서 셸 빌더 (순수 함수 — TermsHtmlView 에서 소비).
 * 컴포넌트 파일과 분리해 테스트가 react-native-webview 를 끌어오지 않게 한다.
 */

/**
 * CSP — XSS 방어 2층(엔진 레벨 백스톱). 정제(1층, `sanitizeTermsWebViewHtml`)를 우회한
 * 잔여 스크립트·인라인 핸들러도 `default-src 'none'` 으로 실행 차단.
 * `injectedJavaScript`(HEIGHT_REPORT_SCRIPT)는 WKUserScript(iOS)/evaluateJavascript(Android)
 * 경로라 페이지 CSP 의 영향을 받지 않는다.
 *
 * ⚠️ 이 CSP 는 방어의 **최종 백스톱**이다. regex sanitizer(1층)는 단독으로 우회 가능하므로
 *    (`<img/onerror=>` 슬래시 구분·엔티티 인코딩 `javascript:` 등), `script-src` 추가나
 *    `default-src` 완화는 금지. 변경 시 `sanitizeTermsWebViewHtml.test.ts` 의 완화-금지 가드가 깨진다.
 */
const TERMS_CSP_META = `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:;">`

/**
 * 서버 content 는 `<h1>약관명</h1>` 으로 시작 — 헤더 타이틀과 중복되므로 첫 h1 제거.
 * 서버 약관 포맷이 일관되지 않아 클라이언트가 title 을 별도로 prepend 하지 않고
 * content 만 그대로 렌더한다.
 */
export const stripLeadingTitleH1 = (html: string) =>
  html.replace(/^\s*<h1[^>]*>[\s\S]*?<\/h1>\s*/i, '')

export const buildTermsDetailHtml = (content: string) => `<!DOCTYPE html>
<html lang="ko">
<head>
${TERMS_CSP_META}
<meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0">
<style>
  body {
    font-family: -apple-system, BlinkMacSystemFont, 'Pretendard', sans-serif;
    color: #1A1A1A;
    font-size: 16px;
    line-height: 28px;
    margin: 0;
    padding: 16px 0;
    word-break: keep-all;
    background: transparent;
  }
  h1 { font-size: 18px; font-weight: 600; color: #1A1A1A; margin: 16px 0 12px; }
  h2 { font-size: 16px; font-weight: 600; color: #1A1A1A; margin: 16px 0 8px; }
  h3 { font-size: 15px; font-weight: 500; color: #1A1A1A; margin: 12px 0 6px; }
  p { margin: 6px 0; white-space: pre-wrap; }
  ol, ul { padding-left: 20px; margin: 6px 0; }
  li { margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin: 8px 0; font-size: 13px; }
  th, td { vertical-align: top; text-align: center; }
  th { background: #F6F8F9; font-weight: 600; padding: 14px 8px; border-top: 1px solid #DDDDDD; border-bottom: 1px solid #DDDDDD; }
  td { padding: 20px 8px; border-bottom: 1px solid #DDDDDD; }
  strong { font-weight: 600; }
</style>
</head>
<body>${content}</body>
</html>`
