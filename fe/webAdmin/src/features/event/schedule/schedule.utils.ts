import type { ScheduleDate } from '@/features/event/schedule/types'
import { toYmd } from '@/shared/lib/format'

/** 요일 약어 → 한국어 전체 이름 */
export const DAY_LABEL_MAP: Record<string, string> = {
  MON: '월요일',
  TUE: '화요일',
  WED: '수요일',
  THU: '목요일',
  FRI: '금요일',
  SAT: '토요일',
  SUN: '일요일',
  월: '월요일',
  화: '화요일',
  수: '수요일',
  목: '목요일',
  금: '금요일',
  토: '토요일',
  일: '일요일',
}

const WEEKDAYS_KO = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'] as const

/** `eventDate`(id) + API `dayOfWeek`로 전체 요일 문장(…요일) 결정 */
const resolveWeekdayFull = (date: ScheduleDate): string => {
  const raw = date.day ?? ''
  if (raw.includes('요일')) return raw
  const mapped = DAY_LABEL_MAP[raw] ?? DAY_LABEL_MAP[raw.toUpperCase()]
  if (mapped) return mapped
  const id = toYmd(date.id)
  if (id.length === 8) {
    const y = Number(id.slice(0, 4))
    const m = Number(id.slice(4, 6)) - 1
    const d = Number(id.slice(6, 8))
    const js = new Date(y, m, d)
    if (!Number.isNaN(js.getTime())) return WEEKDAYS_KO[js.getDay()]
  }
  return raw
}

/**
 * 세부일정 아코디언 트리거: "11월 03일 월요일"
 */
export const formatScheduleDateCardLabel = (date: ScheduleDate | undefined): string => {
  if (!date) return ''
  const monthDay = date.date
  const w = resolveWeekdayFull(date)
  return w ? `${monthDay} ${w}` : monthDay
}

/**
 * 모달·입력 읽기전용: "2026년 5월 15일 금요일" (…요일 전체)
 */
export const formatScheduleDateLabel = (date: ScheduleDate | undefined): string => {
  if (!date) return ''
  const normalizedId = toYmd(date.id)
  const year = normalizedId.slice(0, 4)
  const month = date.date.match(/\d+/)?.[0] ?? ''
  const day = date.date.match(/\d+/g)?.[1] ?? ''
  const w = resolveWeekdayFull(date)
  return `${year}년 ${month}월 ${day}일${w ? ` ${w}` : ''}`
}
