import type { BadgeVariant } from '@/shared/ui/badge'

/**
 * 역할 코드(API userRole codeId) → Badge variant 상수 맵
 * 서버 ROLE codeId: O(총관리자) R(대표관리자) A(관리자) U(사용자) P(운영파트너)
 */
export const ROLE_BADGE_VARIANT: Record<string, BadgeVariant> = {
  O: 'primary',
  R: 'primary',
  A: 'primary-light',
  U: 'default',
  P: 'secondary-light',
}

/**
 * 단일 codeId(O/R/A/U/P)로 정규화 — api·webAdmin `mapServerUserRoleToUserRole` 별칭과 동일
 * (서버가 codeId만 주면 아래 긴 키는 타지 않음)
 */
const SERVER_USER_ROLE_TO_CODE: Record<string, keyof typeof ROLE_BADGE_VARIANT> = {
  O: 'O',
  R: 'R',
  A: 'A',
  U: 'U',
  P: 'P',
}

/**
 * 조직 선택·마이페이지 배지 공통 — trim/대문자/별칭 처리 후 variant 결정
 */
export const getRoleBadgeVariant = (raw: string | undefined | null): BadgeVariant => {
  if (raw == null || !String(raw).trim()) return 'default'
  const k = String(raw).trim().toUpperCase()
  const code = SERVER_USER_ROLE_TO_CODE[k] ?? (k in ROLE_BADGE_VARIANT ? k : '')
  return ROLE_BADGE_VARIANT[code] ?? 'default'
}
