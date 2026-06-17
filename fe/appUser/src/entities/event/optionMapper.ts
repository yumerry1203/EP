/**
 * 옵션일정 매퍼 — features/today, features/events 공유 위해 entities 위치
 */

import type {
  EventOptionScheduleSetListItem,
  EventOptionScheduleSetListItemDetail,
  EventOptionScheduleSetListItemItem,
  EventScheduleDateGroup,
  ScheduleListItem,
} from '@repo/api/schedule'
import { isEventScheduleUnifiedDto, unifiedOptionRowToOptionSetSummary } from '@repo/api/schedule'

import { mapServerScheduleToLocal } from '@/entities/event/scheduleMapper'
import type { Option, ScheduleItem } from '@/entities/event/types'
import { formatScheduleDeadlineLabel } from '@/shared/lib/format'

export const mapOptionScheduleDetailToScheduleItem = (
  groupEventDate: string,
  set: EventOptionScheduleSetListItem,
  item: EventOptionScheduleSetListItemItem,
  detail: EventOptionScheduleSetListItemDetail,
  eventNo?: number
): ScheduleItem => {
  const synthetic: ScheduleListItem = {
    eventScheduleNo: detail.eventScheduleNo ?? detail.optionScheduleDetailNo ?? 0,
    eventScheduleCode:
      detail.eventScheduleCode ??
      `${set.optionScheduleCode}-${item.optionScheduleItemNo}-${detail.eventScheduleNo ?? detail.optionScheduleDetailNo}`,
    eventDate: set.eventDate,
    startDatetime: detail.startDatetime,
    endDatetime: detail.endDatetime,
    scheduleType: detail.scheduleType,
    scheduleName: `${set.optionScheduleName} — ${item.itemName}`,
    departurePlaceGuideText: detail.departurePlaceGuideText,
    arrivalPlaceGuideText: detail.arrivalPlaceGuideText,
    departurePlaceName: detail.departurePlaceName,
    departureLatitude: detail.departureLatitude,
    departureLongitude: detail.departureLongitude,
    arrivalPlaceName: detail.arrivalPlaceName,
    arrivalLatitude: detail.arrivalLatitude,
    arrivalLongitude: detail.arrivalLongitude,
    allParticipantYn: 'Y',
    participantCount: item.participantCount,
    cancelYn: item.cancelYn,
    operatorNoticeContent: detail.operatorNoticeContent,
    allNoticeContent: detail.allNoticeContent,
  }
  return mapServerScheduleToLocal(synthetic, {
    eventDate: groupEventDate || set.eventDate,
    eventNo,
  })
}

/** 옵션일정(통합 OPTION 행) 상세 구간을 ScheduleItem 으로 펼침 */
export const flattenOptionScheduleItemsFromGroups = (
  groups: EventScheduleDateGroup[],
  eventNo?: number
): ScheduleItem[] => {
  const out: ScheduleItem[] = []
  for (const g of groups) {
    const eventDate = g.eventDate
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row) && row.scheduleClassification === 'OPTION') {
        const set = unifiedOptionRowToOptionSetSummary(row)
        for (const it of set.itemList) {
          for (const d of it.detailList) {
            out.push(mapOptionScheduleDetailToScheduleItem(eventDate, set, it, d, eventNo))
          }
        }
      }
    }
  }
  return out
}

/** 옵션일정 세트 전체 데이터 (팝업용 — itemList 포함) */
export const listOptionScheduleSetsFromGroups = (
  groups: EventScheduleDateGroup[]
): EventOptionScheduleSetListItem[] => {
  const seen = new Set<string>()
  const out: EventOptionScheduleSetListItem[] = []
  for (const g of groups) {
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row) && row.scheduleClassification === 'OPTION') {
        const code = row.scheduleCode
        if (seen.has(code)) continue
        seen.add(code)
        out.push(unifiedOptionRowToOptionSetSummary(row))
      }
    }
  }
  return out
}

/** 옵션일정 세트 단위 요약 (행사 상세 카드용) */
export const listOptionScheduleSummariesFromGroups = (
  groups: EventScheduleDateGroup[]
): Option[] => {
  const seen = new Set<string>()
  const out: Option[] = []
  for (const g of groups) {
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row) && row.scheduleClassification === 'OPTION') {
        const code = row.scheduleCode
        if (seen.has(code)) continue
        seen.add(code)
        const deadline = row.registrationDeadlineDate ?? ''
        out.push({
          title: row.scheduleName,
          option: row.targetDisplayText || '',
          date: formatScheduleDeadlineLabel(deadline),
          deadlineYmd: deadline,
          choices: [],
        })
      }
    }
  }
  return out
}
