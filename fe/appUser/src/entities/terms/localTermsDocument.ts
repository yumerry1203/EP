import privacyPolicy from './data/privacyPolicy.json'
import termsOfService from './data/termsOfService.json'
import type { TermsDocumentType } from './termsCode'

export interface TermsDocument {
  /** 화면 내 표시 제목 */
  title: string
  /** 약관 버전 (예: "v1") */
  version: string
  /** 시행일 (YYYY-MM-DD). 없으면 null */
  effectiveDate: string | null
  /** 본문 HTML (TermsHtmlView 로 렌더) */
  contentHtml: string
}

const escapeHtml = (text: string) =>
  text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** termsOfService.json 의 chapters 구조를 TermsHtmlView 용 HTML 로 변환 */
const chaptersToHtml = (chapters: typeof termsOfService.chapters): string =>
  chapters
    .map(
      (chapter) =>
        `<h2>${escapeHtml(chapter.title)}</h2>` +
        chapter.articles
          .map(
            (article) =>
              `<h3>${escapeHtml(article.title)}</h3>` +
              article.content.map((paragraph) => `<p>${escapeHtml(paragraph)}</p>`).join(''),
          )
          .join(''),
    )
    .join('')

/**
 * 설정 화면용 약관 문서 (로컬 정적 소스).
 *
 * @todo (API 전환) 백엔드 약관 screenCode/termsCode 확정 후
 *   `getTermsList(screenCode, true)` 응답으로 교체한다.
 *   현재는 webAdmin `routes/terms/data` 정적 파일(이용약관 chapters / 개인정보 HTML)을
 *   appUser 로 복사해 사용한다 (심사용 1차). 내용 기준 매핑:
 *   - 이용약관   → termsOfService.json (chapters)
 *   - 개인정보   → privacyPolicy.json (v1.html 래핑)
 */
export const getLocalTermsDocument = (type: TermsDocumentType): TermsDocument =>
  type === 'terms'
    ? {
        title: '서비스 이용약관',
        version: termsOfService.version,
        effectiveDate: termsOfService.effectiveDate,
        contentHtml: chaptersToHtml(termsOfService.chapters),
      }
    : {
        title: '개인정보 처리방침',
        version: privacyPolicy.version,
        effectiveDate: privacyPolicy.effectiveDate,
        contentHtml: privacyPolicy.html,
      }
