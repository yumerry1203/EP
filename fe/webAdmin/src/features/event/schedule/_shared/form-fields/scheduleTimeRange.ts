import { z } from 'zod'

import { SCHEDULE_TIME_END_AFTER_START_MESSAGE } from '@/features/event/schedule/constants'
import { formatDate, parseHm12 } from '@/shared/lib/format'

/** RHF·Zod 공통 — 시작/종료 시·분 4필드 */
export type ScheduleTimeRangeValues = {
  startHour: string
  startMinute: string
  endHour: string
  endMinute: string
}

export const EMPTY_SCHEDULE_TIME_RANGE: ScheduleTimeRangeValues = {
  startHour: '',
  startMinute: '',
  endHour: '',
  endMinute: '',
}

export const scheduleTimeRangeZodFields = {
  startHour: z.string(),
  startMinute: z.string(),
  endHour: z.string(),
  endMinute: z.string(),
} as const

const hmInRange = (h: number, m: number) => h >= 0 && h <= 23 && m >= 0 && m <= 59

export type ScheduleTimeRangeValidationMode = 'strict' | 'presence'

export type AddScheduleTimeRangeZodIssuesOptions = {
  /** Zod issue path (default: `startHour`) */
  errorPath?: string | readonly [string, ...string[]]
  /**
   * - `strict`: 0–23/0–59 숫자 검증 (일정·옵션 아이템 폼)
   * - `presence`: 4필드 모두 채워졌는지만 확인 후 순서 검증 (옵션 세트 폼)
   */
  mode?: ScheduleTimeRangeValidationMode
  missingMessage?: string
}

export const parseScheduleTimeRangeParts = (values: ScheduleTimeRangeValues) => {
  const sh = Number.parseInt(values.startHour, 10)
  const sm = Number.parseInt(values.startMinute, 10)
  const eh = Number.parseInt(values.endHour, 10)
  const em = Number.parseInt(values.endMinute, 10)
  return { sh, sm, eh, em }
}

export const isScheduleTimeRangeHmValid = (sh: number, sm: number, eh: number, em: number) =>
  Number.isFinite(sh) &&
  Number.isFinite(sm) &&
  Number.isFinite(eh) &&
  Number.isFinite(em) &&
  hmInRange(sh, sm) &&
  hmInRange(eh, em)

const toIssuePath = (errorPath: string | readonly [string, ...string[]]) =>
  typeof errorPath === 'string' ? [errorPath] : [...errorPath]

/** 검증 실패 시 `true` 반환 */
export const addScheduleTimeRangeZodIssues = (
  values: ScheduleTimeRangeValues,
  ctx: z.RefinementCtx,
  options?: AddScheduleTimeRangeZodIssuesOptions,
): boolean => {
  const errorPath = toIssuePath(options?.errorPath ?? 'startHour')
  const mode = options?.mode ?? 'strict'

  if (mode === 'presence') {
    const hasStart = values.startHour && values.startMinute
    const hasEnd = values.endHour && values.endMinute
    if (!hasStart || !hasEnd) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: errorPath,
        message: options?.missingMessage ?? '일정 시간을 설정해 주세요.',
      })
      return true
    }
    const { sh, sm, eh, em } = parseScheduleTimeRangeParts(values)
    if (sh * 60 + sm >= eh * 60 + em) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: errorPath,
        message: SCHEDULE_TIME_END_AFTER_START_MESSAGE,
      })
      return true
    }
    return false
  }

  const missingMessage = options?.missingMessage ?? '시작·종료 시간을 선택해 주세요.'
  const { sh, sm, eh, em } = parseScheduleTimeRangeParts(values)

  if (!isScheduleTimeRangeHmValid(sh, sm, eh, em)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: errorPath,
      message: missingMessage,
    })
    return true
  }

  if (sh * 60 + sm >= eh * 60 + em) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      path: errorPath,
      message: SCHEDULE_TIME_END_AFTER_START_MESSAGE,
    })
    return true
  }

  return false
}

/** API `YYYYMMDDHHMM` 12자리 → 폼 4필드 */
export const scheduleTimeRangeFromDatetime12 = (
  startDatetime: string,
  endDatetime: string,
): ScheduleTimeRangeValues => {
  const s = parseHm12(startDatetime)
  const e = parseHm12(endDatetime)
  return {
    startHour: s.hour,
    startMinute: s.minute,
    endHour: e.hour,
    endMinute: e.minute,
  }
}

/** 폼 4필드 + 행사 YYYYMMDD → API `startDatetime`/`endDatetime` */
export const scheduleTimeRangeToApiDatetimes = (
  eventYmd8: string,
  values: ScheduleTimeRangeValues,
) => ({
  startDatetime: formatDate.toApiYYYYMMDDHHMIFromYmd(
    eventYmd8,
    values.startHour,
    values.startMinute,
  ),
  endDatetime: formatDate.toApiYYYYMMDDHHMIFromYmd(eventYmd8, values.endHour, values.endMinute),
})
