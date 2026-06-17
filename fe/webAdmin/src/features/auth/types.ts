import type { TermsDetailResponse, TermsReagreeItem } from '@repo/api/terms'

/** 로그인 스텁 + getTermsDetail 병합 행 (화면·동의 termsNo 추출) */
export type ReagreeTermRow = TermsReagreeItem & TermsDetailResponse
