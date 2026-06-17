/**
 * 운영자 역할 코드 — 서버 공통코드 ROLE(O/R/A/U/P)에서 U(일반 사용자)를 제외한 집합.
 * 원천: `@repo/api/auth` USER_ROLE_CODES
 */
export const OPERATOR_ROLES = ['O', 'R', 'A', 'P'] as const
export type OperatorRole = (typeof OPERATOR_ROLES)[number]
