// 도메인 타입은 entities에서 관리 — re-export로 하위 호환 유지
export type { NotiItem, NotiType } from '@/entities/notification/types'

/**
 * 알림 메시지 세그먼트
 * parseNotiMessage() 의 반환 타입 (렌더링 전용)
 */
export interface NotiMessageSegment {
  text: string
  highlight?: boolean
}

/**
 * 알림 필터 옵션
 */
export interface NotiFilterOption {
  value: string
  label: string
}
