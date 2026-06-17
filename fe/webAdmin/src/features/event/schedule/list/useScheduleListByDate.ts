import type { EventScheduleDateGroup, EventScheduleListRow, ScheduleListItem } from '@repo/api/schedule'
import {
  getEventScheduleList,
  isEventScheduleUnifiedDto,
  unifiedNormalRowToScheduleListItem,
  unifiedOptionRowToOptionSetSummary,
} from '@repo/api/schedule'
import { useQuery } from '@tanstack/react-query'

import { useEventSelectionStore } from '@/entities/event/store'
import { buildScheduleFromOptionSet, mapOptionSetItemListToChildSchedules } from '@/features/event/schedule/_shared/option-view/optionSetView.utils'
import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import type { Schedule, ScheduleDate } from '@/features/event/schedule/types'
import { formatDate, formatMdKo, splitYmdHm } from '@/shared/lib/format'

// ─── 매퍼 ─────────────────────────────────────────────────────────────────────

const mapScheduleItem = (item: ScheduleListItem): Schedule => {
  const startParts = splitYmdHm(item.startDatetime)
  const endParts = splitYmdHm(item.endDatetime)
  const time =
    startParts.time && endParts.time ? `${startParts.time} - ${endParts.time}` : ''

  const departure = item.departurePlaceName ?? ''
  const destination = item.arrivalPlaceName ?? ''
  const locationParts = [departure, destination].filter(Boolean)
  const location = locationParts.length === 2
    ? `${locationParts[0]} → ${locationParts[1]}`
    : (locationParts[0] ?? '')

  return {
    id: String(item.eventScheduleNo),
    title: item.scheduleName,
    tag: item.scheduleType || null,
    time,
    location,
    departure,
    destination,
    participantsCount: item.participantCount,
    scheduleCode: item.eventScheduleCode,
    isCanceled: item.cancelYn === 'Y',
    operatorNoticeContent: item.operatorNoticeContent,
    allNoticeContent: item.allNoticeContent,
    _rawItem: item,
  }
}

/** server-docs 통합 `scheduleList` 한 줄 → `Schedule`(일반 1개 또는 옵션세트 부모+children 1개) */
const mapUnifiedListRowToSchedules = (row: EventScheduleListRow): Schedule[] => {
  if (isEventScheduleUnifiedDto(row)) {
    if (row.scheduleClassification === 'OPTION') {
      const summary = unifiedOptionRowToOptionSetSummary(row)
      const parent = buildScheduleFromOptionSet(summary, { suppressManagementChrome: true })
      const children = mapOptionSetItemListToChildSchedules(summary).map((c) => ({
        ...c,
        suppressManagementChrome: true,
      }))
      return [{ ...parent, children }]
    }
    if (row.scheduleClassification === 'NORMAL') {
      return [mapScheduleItem(unifiedNormalRowToScheduleListItem(row))]
    }
    return []
  }
  return [mapScheduleItem(row)]
}

export const mapDateGroup = (group: EventScheduleDateGroup): ScheduleDate => {
  const optionScheduleSets = group.scheduleList
    .filter(isEventScheduleUnifiedDto)
    .filter((r) => r.scheduleClassification === 'OPTION')
    .map(unifiedOptionRowToOptionSetSummary)

  const schedules = group.scheduleList
    .filter((row) => !isEventScheduleUnifiedDto(row) || row.scheduleClassification !== 'OPTION')
    .flatMap(mapUnifiedListRowToSchedules)

  return {
    id: group.eventDate.length === 8 ? formatDate.format(group.eventDate, 'yyyy-MM-dd') : group.eventDate,
    date: formatMdKo(group.monthDay),
    day: group.dayOfWeek,
    // 헤더 "일정 N건" = ScheduleDayContent 에서 번호가 매겨지는 카드와 일치시킨다.
    // 옵션일정 세트는 번호 카드로 렌더되므로 포함하고, 취소된 일반 일정은 번호를 받지 않으므로 제외한다.
    scheduleCount: schedules.filter((s) => !s.isCanceled).length + optionScheduleSets.length,
    optionScheduleSets,
    schedules,
  }
}

// ─── 훅 ──────────────────────────────────────────────────────────────────────

export const useScheduleListByDate = (includeCancelled?: boolean) => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useQuery({
    queryKey: scheduleKeys.list(eventCode, includeCancelled),
    queryFn: async () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      const data = await getEventScheduleList(eventCode, includeCancelled ? 'Y' : 'N')
      return data.map(mapDateGroup)
    },
    enabled: !!eventCode,
  })
}
