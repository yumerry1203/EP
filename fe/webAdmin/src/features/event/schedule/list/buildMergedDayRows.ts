import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'

import type { Schedule } from '@/features/event/schedule/types'

/**
 * 기본일정과 옵션일정 세트(통합 `scheduleList` OPTION 행 파생)를 하루 단위로 섞어
 * 목록 번호(1, 2, …)를 일관되게 주기 위한 병합 행.
 * 정렬:
 * 1. 시작일시 문자열(YYYYMMDDHHmm): `sourceOptionSet?.startDatetime`(옵션 세트 부모) · `_rawItem.startDatetime`(일반)
 * 2. 동일 시각이면 `eventScheduleNo` 또는 `mergedSortSecondaryNo` / `optionScheduleNo` 오름차순
 */
export type MergedDayRow =
  | { kind: 'schedule'; schedule: Schedule; sortKey: string }
  | { kind: 'optionSet'; optionSet: EventOptionScheduleSetListItem; sortKey: string }

const sortKeyFromSchedule = (schedule: Schedule): string =>
  schedule.sourceOptionSet?.startDatetime ?? schedule._rawItem?.startDatetime ?? '999999999999'

/** 병합 정렬 시 같은 시각이면 사용하는 보조 번호 (일반=eventScheduleNo, 옵션 부모=옵션 세트 번호) */
const secondaryScheduleNo = (schedule: Schedule): number =>
  schedule._rawItem?.eventScheduleNo ?? schedule.mergedSortSecondaryNo ?? 0

const secondaryNo = (row: MergedDayRow): number =>
  row.kind === 'schedule' ? secondaryScheduleNo(row.schedule) : row.optionSet.optionScheduleNo

export const buildMergedDayRows = (
  schedules: Schedule[],
  optionSets: EventOptionScheduleSetListItem[]
): MergedDayRow[] => {
  const rows: MergedDayRow[] = [
    ...schedules.map((schedule) => {
      const sortKey = sortKeyFromSchedule(schedule)
      return { kind: 'schedule' as const, schedule, sortKey }
    }),
    ...optionSets.map((optionSet) => ({
      kind: 'optionSet' as const,
      optionSet,
      sortKey: optionSet.startDatetime,
    })),
  ]
  rows.sort((a, b) => {
    const byTime = a.sortKey.localeCompare(b.sortKey)
    if (byTime !== 0) return byTime
    return secondaryNo(a) - secondaryNo(b)
  })
  return rows
}
