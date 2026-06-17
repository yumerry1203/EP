import type { OptionApplicationStatus } from '@repo/api/schedule'

export type { OptionApplicationStatus } from '@repo/api/schedule'

export type OptionApplicationStatusBadgeStyle = {
  textClass: string
  showDDay: boolean
}

/**
 * 옵션일정 헤더 접수 상태 뱃지 스타일 — 라벨은 `useCodeList('OPTION_APPLICATION_STATUS')` codeName.
 * @see eventProgressStatusCanon `EVENT_PROGRESS_BADGE` (variant만 FE 고정)
 */
export const OPTION_APPLICATION_STATUS_BADGE_STYLE: Record<
  OptionApplicationStatus,
  OptionApplicationStatusBadgeStyle
> = {
  W: { textClass: 'text-body-8 text-gray-3', showDDay: false },
  O: { textClass: 'text-body-7 text-gray-3', showDDay: true },
  C: { textClass: 'text-body-7 text-gray-1', showDDay: false },
}
