/**
 * 권한 상수 정의
 * 
 * 형식: {리소스}:{액션}
 * 액션: read, write, delete, manage
 */
export const PERMISSIONS = {
  // 행사 관리
  EVENTS_READ: 'events:read',
  EVENTS_WRITE: 'events:write',
  EVENTS_DELETE: 'events:delete',
  EVENTS_MANAGE: 'events:manage',

  // 일정 관리
  SCHEDULE_READ: 'schedule:read',
  SCHEDULE_WRITE: 'schedule:write',
  SCHEDULE_DELETE: 'schedule:delete',
  SCHEDULE_MANAGE: 'schedule:manage',

  // 참가자 관리
  PARTICIPANTS_READ: 'participants:read',
  PARTICIPANTS_WRITE: 'participants:write',
  PARTICIPANTS_DELETE: 'participants:delete',
  PARTICIPANTS_MANAGE: 'participants:manage',

  // 체크인 관리
  CHECKINS_READ: 'checkins:read',
  CHECKINS_WRITE: 'checkins:write',
  CHECKINS_MANAGE: 'checkins:manage',

  // 조직 관리
  ORGANIZATION_READ: 'organization:read',
  ORGANIZATION_WRITE: 'organization:write',
  ORGANIZATION_DELETE: 'organization:delete',
  ORGANIZATION_MANAGE: 'organization:manage',

  // 회사 정보
  COMPANY_READ: 'company:read',
  COMPANY_WRITE: 'company:write',
  COMPANY_MANAGE: 'company:manage',

  // PII 마스킹 해제
  PII_MASK_UNLOCK_GRANT: 'pii-mask-unlock:grant',
  PII_MASK_UNLOCK_REVOKE: 'pii-mask-unlock:revoke',

  // 시스템 관리
  SYSTEM_MANAGE: 'system:manage',
} as const

/**
 * 역할별 권한 매핑 — 키는 서버 userRole 단일 문자 코드와 동일
 */
export const ROLE_PERMISSIONS: Record<string, string[]> = {
  // 총관리자(O) · 대표관리자(R): 모든 권한
  O: Object.values(PERMISSIONS),
  R: Object.values(PERMISSIONS),

  // 관리자(A)
  A: [
    PERMISSIONS.EVENTS_MANAGE,
    PERMISSIONS.SCHEDULE_MANAGE,
    PERMISSIONS.PARTICIPANTS_MANAGE,
    PERMISSIONS.CHECKINS_MANAGE,
    PERMISSIONS.ORGANIZATION_READ,
    PERMISSIONS.COMPANY_READ,
    PERMISSIONS.PII_MASK_UNLOCK_GRANT,
    PERMISSIONS.PII_MASK_UNLOCK_REVOKE,
  ],

  // 운영파트너(P)
  P: [
    PERMISSIONS.EVENTS_READ,
    PERMISSIONS.EVENTS_WRITE,
    PERMISSIONS.SCHEDULE_READ,
    PERMISSIONS.SCHEDULE_WRITE,
    PERMISSIONS.PARTICIPANTS_READ,
    PERMISSIONS.CHECKINS_READ,
    PERMISSIONS.CHECKINS_WRITE,
    PERMISSIONS.PII_MASK_UNLOCK_GRANT,
    PERMISSIONS.PII_MASK_UNLOCK_REVOKE,
  ],

  // 일반(U)
  U: [
    PERMISSIONS.EVENTS_READ,
    PERMISSIONS.SCHEDULE_READ,
  ],
}

