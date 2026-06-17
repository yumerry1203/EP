export type TermsDocumentType = 'terms' | 'privacy'

/**
 * 문서 유형 → 서버 `termsCode` 매핑.
 *
 * 확정 근거: 서버 OpenAPI 예시(`tb_terms` 시드 기준) — `terms/getTermsList` 응답의
 *   `termsCode: "TOS"`(서비스 이용약관) / `"PRIVACY"`(개인정보 처리방침).
 *   (FE 일부 테스트 픽스처의 `TERMS_SERVICE`/`TERMS_PRIVACY` 는 실제 서버값과 다름)
 */
export const TERMS_CODE: Record<TermsDocumentType, string> = {
  terms: 'TOS',
  privacy: 'PRIVACY',
}
