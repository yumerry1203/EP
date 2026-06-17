import type { NotificationListData } from '@repo/api/notification'

import { formatYmdHms } from './factories/dateFactory'

const now = new Date()

const buildNotification = (
  notificationNo: number,
  title: string,
  content: string,
  readYn: 'Y' | 'N',
  daysAgo: number
): NotificationListData['list'][number] => {
  const d = new Date(now)
  d.setDate(d.getDate() - daysAgo)
  d.setHours(9 + (notificationNo % 8), (notificationNo * 7) % 60, 0, 0)
  return {
    notificationNo,
    notificationType: 'SYSTEM',
    title,
    content,
    link: null,
    regAt: formatYmdHms(d),
    readYn,
  }
}

const NOTIFICATIONS = [
  buildNotification(1, '행사 일정이 등록되었습니다', '2026 여름 워크샵 일정 3건이 추가되었습니다.', 'N', 0),
  buildNotification(2, '참가자 초대가 완료되었습니다', '개발팀 12명에게 참가 초대를 발송했습니다.', 'N', 0),
  buildNotification(3, '객실 배정 확정 안내', '6월 1일 숙박 객실 배정이 확정되었습니다.', 'Y', 1),
  buildNotification(4, '교통수단 배정 알림', '공항 셔틀버스 탑승 안내를 확인해 주세요.', 'N', 1),
  buildNotification(5, '조직 구성원 가입 승인', '마케팅팀 신규 구성원 2명이 가입했습니다.', 'Y', 2),
  buildNotification(6, '행사 마감일 임박', '신입사원 오리엔테이션 마감일이 7일 남았습니다.', 'N', 2),
  buildNotification(7, '일정 공유 완료', '가을 세미나 일정이 참가자에게 공유되었습니다.', 'Y', 3),
  buildNotification(8, '단체복 입력 마감', '단체복 사이즈 입력 마감일이 내일입니다.', 'N', 3),
  buildNotification(9, '시스템 점검 안내', '6월 20일 02:00~04:00 시스템 점검이 예정되어 있습니다.', 'Y', 5),
  buildNotification(10, '객실 자동배정 대기', '임시 배정 건 3건의 확정이 필요합니다.', 'N', 4),
  buildNotification(11, '참가 응답 현황', '참가 대기 8명, 참가 확정 42명입니다.', 'Y', 6),
  buildNotification(12, '교육 프로그램 안내', 'CS 교육 프로그램 일정을 확인해 주세요.', 'N', 7),
]

const unread = NOTIFICATIONS.filter((n) => n.readYn === 'N').length

export const mockNotificationList: NotificationListData = {
  list: NOTIFICATIONS,
  overLimitYn: 'N',
  unreadCountCurrentClient: unread,
  unreadCountOtherClient: 1,
}

export const mockNotificationReadResponse = {
  readCount: 1,
  unreadCountCurrentClient: Math.max(0, unread - 1),
  unreadCountOtherClient: 1,
}
