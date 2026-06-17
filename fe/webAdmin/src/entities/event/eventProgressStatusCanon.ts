import { type BadgeVariant } from '@/shared/ui/badge'/** API·getEventList `progressStatus` — 짧은 코드로 통일 (P / IP / C / X) */
export const EVENT_PROGRESS_STATUS_CODES = ['P', 'IP', 'C', 'X'] as const
export type EventProgressStatusCode = (typeof EVENT_PROGRESS_STATUS_CODES)[number]

/**
 * 진행상태별 배지 디자인 매핑 — 라벨은 공통코드(`useCodeList('EVENT_PROGRESS_STATUS')`)에서 동적으로 가져온다.
 */
export const EVENT_PROGRESS_BADGE: Record<EventProgressStatusCode, BadgeVariant> = {
  P: 'greenBorder',
  IP: 'greenLight',
  C: 'disabled',
  X: 'disabled',
}

/**
 * 서버 문자열 → 표준 코드. 알 수 없으면 `undefined` (원문 그대로 표시 등은 호출측에서 처리)
 */
export const normalizeEventProgressStatus = (raw: string | null | undefined): EventProgressStatusCode | undefined => {
  if (raw == null) return undefined
  const u = raw.toUpperCase()
  return (EVENT_PROGRESS_STATUS_CODES as readonly string[]).includes(u) ? (u as EventProgressStatusCode) : undefined
}

/** 공통코드 한 행 → 필터/API 키 (`codeId`·`codeNickname` 중 표준값에 맞는 쪽) */
export const eventProgressStatusFromCommonCodeItem = (item: {
  codeId: string
  codeNickname?: string | null
}): EventProgressStatusCode | undefined =>
  normalizeEventProgressStatus(item.codeId) ?? normalizeEventProgressStatus(item.codeNickname)

export const getEventProgressBadgeVariant = (raw: string): BadgeVariant => {
  const c = normalizeEventProgressStatus(raw)
  return c ? EVENT_PROGRESS_BADGE[c] : 'disabled'
}
