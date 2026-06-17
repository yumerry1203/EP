/**
 * FSD entities 도메인 목록
 *
 * entities 수평 import 금지 규칙(ESLint)에서 사용.
 * 새 도메인 추가 시 이 배열만 업데이트하면 됩니다.
 *
 * 실제 src/entities/ 폴더와 동기화 필수.
 */
export const ENTITY_DOMAINS = [
  'auth',
  'client',
  'company',
  'company/group',
  'company/hrCode',
  'company/orgnz',
  'event',
  'event/member',
  // 'event/room' 은 부모 'event' 도메인이 cross-domain import 를 이미 보호한다.
  // 별도 등록 시 'event' 규칙과 충돌해 event/room 내부 형제 import 까지 오발화하므로 추가하지 않음.
  'masking',
  'notification',
  'terms',
]

/**
 * 수평 import를 제한할 도메인 (ENTITY_DOMAINS 전체)
 * entities 간 cross-slice import는 FSD 원칙 위반 — 공유 타입은 shared/types/ 로 이동할 것
 */
export const RESTRICTED_ENTITY_DOMAINS = ENTITY_DOMAINS
