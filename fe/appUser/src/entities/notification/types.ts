/**
 * 서버 notificationType 문자열
 *
 * 확인된 사실 (api-docs `notificationController.html`):
 * - 공통코드 `NOTIFICATION_TYPE` 의 codeId (2자리, 예: `EV` / `SC` / `SY` / …)
 *
 * 미확보:
 * - `NOTIFICATION_TYPE` 전체 codeId 목록
 *
 * SPECS 매핑은 `features/noti/notiTypeMeta.ts` NOTI_TYPE_SPECS 참고
 * (현재 키는 한글 추측 — 백엔드 확정 시 영문 codeId 로 일괄 교체).
 */
export type NotiType = string

/**
 * UI 카드 모델 — NotificationListItemDto DTO 를 이 모델로 변환하는 매퍼 사용
 */
export interface NotiItem {
  /** notificationNo 문자열화 — AppList key 계약 */
  id: string
  /** 서버 notificationType (NOTI_TYPE_SPECS 키) */
  notificationType: NotiType
  /** 서버 title (= 행사명) */
  title: string
  /** 서버 content. [대괄호] 강조 마커 포함 — parseNotiMessage 로 분해 */
  content: string
  /** YYYY.MM.DD HH:MM:SS */
  date: string
  /** readYn === 'Y' */
  isRead: boolean
  /** 서버 link 필드 — 자세히 보기 navigation 용 (resolveNotiLink 입력) */
  link?: string | null
}
