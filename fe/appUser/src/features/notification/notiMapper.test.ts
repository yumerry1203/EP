import type { NotificationListItemDto } from '@repo/api/notification'

import { formatRegAt, mapNotificationDtoToNotiItem } from './notiMapper'

describe('formatRegAt', () => {
  it('YYYYMMDDHH24MISS → YYYY.MM.DD HH:MM:SS', () => {
    expect(formatRegAt('20251218153459')).toBe('2025.12.18 15:34:59')
  })

  it('길이 14 아닌 입력은 빈 문자열', () => {
    expect(formatRegAt('20251218')).toBe('')
    expect(formatRegAt('')).toBe('')
  })

  it('숫자 아닌 문자 포함 시 빈 문자열', () => {
    expect(formatRegAt('2025-12-18-153')).toBe('')
    expect(formatRegAt('abcdefghijklmn')).toBe('')
  })
})

describe('mapNotificationDtoToNotiItem', () => {
  const baseDto: NotificationListItemDto = {
    notificationNo: 42,
    notificationType: '행사초대',
    title: '2026 제주 썸머 페스티벌',
    content: '행사 초대장이 도착했습니다.',
    link: '/events/EVT123',
    regAt: '20251218153459',
    readYn: 'N',
  }

  it('DTO 필드를 UI 모델로 매핑', () => {
    expect(mapNotificationDtoToNotiItem(baseDto)).toEqual({
      id: '42',
      notificationType: '행사초대',
      title: '2026 제주 썸머 페스티벌',
      content: '행사 초대장이 도착했습니다.',
      date: '2025.12.18 15:34:59',
      isRead: false,
      link: '/events/EVT123',
    })
  })

  it('readYn=Y → isRead true', () => {
    const result = mapNotificationDtoToNotiItem({ ...baseDto, readYn: 'Y' })
    expect(result.isRead).toBe(true)
  })

  it('link 가 null 이어도 그대로 보존', () => {
    const result = mapNotificationDtoToNotiItem({ ...baseDto, link: null })
    expect(result.link).toBeNull()
  })
})
