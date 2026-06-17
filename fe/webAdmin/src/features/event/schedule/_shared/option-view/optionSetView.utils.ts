import type {
  EventOptionScheduleSetListItem,
  EventOptionScheduleSetListItemDetail,
  EventOptionScheduleSetListItemItem,
} from '@repo/api/schedule'

import type { Schedule, ScheduleDepthItem } from '@/features/event/schedule/types'
import { splitYmdHm } from '@/shared/lib/format'

const formatTimeRange = (start: string, end: string): string => {
  const s = splitYmdHm(start)
  const e = splitYmdHm(end)
  return s.time && e.time ? `${s.time} - ${e.time}` : ''
}

/** API 옵션세트 한 건 → 헤더/모달용 부모 Schedule(제목·시간·접수인원·코드) */
export const buildScheduleFromOptionSet = (
  set: EventOptionScheduleSetListItem,
  opts?: { suppressManagementChrome?: boolean }
): Schedule => ({
  id: `opt-set-${set.optionScheduleNo}`,
  title: set.optionScheduleName,
  time: formatTimeRange(set.startDatetime, set.endDatetime),
  location: '',
  destination: '',
  participantsCount: set.targetRegisteredCount,
  scheduleCode: set.optionScheduleCode,
  isOptionSchedule: true,
  sourceOptionSet: set,
  mergedSortSecondaryNo: set.optionScheduleNo,
  suppressManagementChrome: opts?.suppressManagementChrome,
})

// 옵션 아이템의 detail 한 구간 → ScheduleItem 구간 행(유형·시간·장소·일정코드)
const mapDetailToDepthItem = (
  _set: EventOptionScheduleSetListItem,
  item: EventOptionScheduleSetListItemItem,
  d: EventOptionScheduleSetListItemDetail,
  index: number
): ScheduleDepthItem => ({
  id: `opt-${item.optionScheduleItemNo}-det-${d.optionScheduleDetailNo ?? index}`,
  scheduleType: d.scheduleType,
  time: formatTimeRange(d.startDatetime, d.endDatetime),
  departure: d.departurePlaceName || undefined,
  destination: d.arrivalPlaceName || undefined,
  place: d.departurePlaceName || undefined,
  scheduleCode: d.eventScheduleCode ?? '',
  isCanceled: d.cancelYn === 'Y',
})

// detailList가 있으면 매핑, 없으면 아이템 시간·기타(ET) 1행 placeholder로 depth 채움
const buildDepthItemsForItem = (
  set: EventOptionScheduleSetListItem,
  item: EventOptionScheduleSetListItemItem
): ScheduleDepthItem[] => {
  const list = (item.detailList ?? []).slice().sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
  if (list.length > 0) {
    return list.map((d, i) => mapDetailToDepthItem(set, item, d, i))
  }
  return [
    {
      id: `opt-item-${item.optionScheduleItemNo}-ph`,
      scheduleType: 'ET',
      time: formatTimeRange(item.startDatetime, item.endDatetime),
      place: '—',
      scheduleCode: set.optionScheduleCode,
    },
  ]
}

// itemList 한 옵션 → ScheduleItem에 넣을 자식 Schedule(depthItems 포함)
const mapListItemToChildSchedule = (
  set: EventOptionScheduleSetListItem,
  item: EventOptionScheduleSetListItemItem
): Schedule => ({
  id: `opt-item-${item.optionScheduleItemNo}`,
  optionScheduleItemNo: item.optionScheduleItemNo,
  title: item.itemName,
  time: formatTimeRange(item.startDatetime, item.endDatetime),
  depthItems: buildDepthItemsForItem(set, item),
  location: '',
  destination: '',
  participantsCount: item.participantCount,
  maxParticipants: item.maxParticipantCount,
  scheduleCode: set.optionScheduleCode,
  isOptionSchedule: true,
  isCanceled: item.cancelYn === 'Y',
})

// 옵션세트 itemList 정렬·매핑 → 회색 박스 ScheduleItem용 자식 Schedule 배열
export const mapOptionSetItemListToChildSchedules = (
  set: EventOptionScheduleSetListItem
): Schedule[] => {
  const raw = set.itemList
  if (!Array.isArray(raw)) return []
  return raw
    .slice()
    .sort((a: EventOptionScheduleSetListItemItem, b: EventOptionScheduleSetListItemItem) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((item: EventOptionScheduleSetListItemItem) => mapListItemToChildSchedule(set, item))
}
