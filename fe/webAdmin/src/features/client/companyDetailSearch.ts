import { z } from 'zod'

/**
 * 회사 상세 라우트 search param 스키마.
 *
 * `eventRouteSearch.ts` 패턴 준수 — 라우트 파일 인라인 정의 대신 features에서 관리.
 * ARCHITECTURE §규칙 11: routes는 파라미터 파싱·가드·레이아웃 조합만 담당.
 */
export const companyDetailSearchSchema = z.object({
  clientNo: z.coerce.number(),
})

