import type { NotificationListItemDto } from '@repo/api/notification'

import type { NotiItem } from '@/entities/notification/types'

/**
 * regAt(YYYYMMDDHH24MISS) → "YYYY.MM.DD HH:MM:SS"
 *
 * 파싱 실패 시 빈 문자열 반환 (UI 측에서 폴백 가능).
 * vanilla JS — date-fns 의존성 없음 (appUser/shared/lib/format 정책).
 */
export const formatRegAt = (regAt: string): string => {
  if (!regAt || regAt.length !== 14) return ''
  if (!/^\d{14}$/.test(regAt)) return ''
  const y = regAt.slice(0, 4)
  const m = regAt.slice(4, 6)
  const d = regAt.slice(6, 8)
  const hh = regAt.slice(8, 10)
  const mm = regAt.slice(10, 12)
  const ss = regAt.slice(12, 14)
  return `${y}.${m}.${d} ${hh}:${mm}:${ss}`
}

/**
 * 서버 NotificationListItemDto → UI NotiItem 변환
 *
 * @see entities/noti/types.ts NotiItem
 * @see packages/api/src/modules/notification.ts NotificationListItemDto
 */
export const mapNotificationDtoToNotiItem = (dto: NotificationListItemDto): NotiItem => ({
  id: String(dto.notificationNo),
  notificationType: dto.notificationType,
  title: dto.title,
  content: dto.content,
  date: formatRegAt(dto.regAt),
  isRead: dto.readYn === 'Y',
  link: dto.link,
})
