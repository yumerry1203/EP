import { mapOptionSetItemListToChildSchedules } from '@/features/event/schedule/_shared/option-view/optionSetView.utils'
import type { MergedDayRow } from '@/features/event/schedule/list/buildMergedDayRows'
import type { Schedule } from '@/features/event/schedule/types'

/**
 * 취소 일정 포함 여부에 따라 일정 목록을 필터링한다.
 */
export const filterSchedules = (schedules: Schedule[], showCanceled: boolean): Schedule[] =>
  schedules.filter((s) => showCanceled || !s.isCanceled)

/**
 * 일괄 체크·전체참가: 체크 가능(취소 제외) 일정 id와, 그중 옵션참가 일정 id(부모/세트는 제외, 하위 항만).
 *
 * `scheduleCodeById`: 일반 일정의 **선택 id(`schedule.id` = `eventScheduleNo`) → `eventScheduleCode`** 매핑.
 * 전체참가 API(`updateEventScheduleParticipant`)의 `eventScheduleCodeList`는 OpenAPI 상 **일정코드**(`eventScheduleCode`)
 * 목록이므로, UI 식별자(번호)를 그대로 보내지 않고 이 맵으로 코드를 해소해 전송한다.
 * 옵션 일정은 전체참가 대상이 아니므로(소비처에서 `optionScheduleIdSet`으로 제외) 코드 맵에 넣지 않는다.
 */
export const collectBulkSelection = (
  merged: MergedDayRow[],
  showCanceled: boolean,
  isShared: boolean
): { bulkSelectIds: string[]; optionScheduleIdSet: Set<string>; scheduleCodeById: Map<string, string> } => {
  const bulkSelectIds: string[] = []
  const optionScheduleIdSet = new Set<string>()
  const scheduleCodeById = new Map<string, string>()

  for (const r of merged) {
    if (r.kind === 'optionSet') {
      const children = filterSchedules(
        mapOptionSetItemListToChildSchedules(r.optionSet),
        showCanceled
      )
      for (const c of children) {
        if (c.suppressManagementChrome) continue
        if (c.isCanceled) continue
        if (!isShared) continue
        bulkSelectIds.push(c.id)
        optionScheduleIdSet.add(c.id)
      }
    } else {
      const s = r.schedule
      const isOpt = s.isOptionSchedule ?? false
      if (isOpt && s.children && s.children.length > 0) {
        const children = filterSchedules(s.children, showCanceled)
        for (const c of children) {
          if (c.suppressManagementChrome) continue
          if (c.isCanceled) continue
          if (!isShared) continue
          bulkSelectIds.push(c.id)
          optionScheduleIdSet.add(c.id)
        }
      } else if (!isOpt && !s.isCanceled) {
        bulkSelectIds.push(s.id)
        if (s.scheduleCode) scheduleCodeById.set(s.id, s.scheduleCode)
      }
    }
  }
  return { bulkSelectIds, optionScheduleIdSet, scheduleCodeById }
}
