/**
 * 일정(NORMAL) 데이터 매퍼 — features 간 공유 위해 entities 위치
 *
 * - mapServerScheduleToLocal: ScheduleListItem → ScheduleItem
 * - flattenNormalSchedulesFromGroups: EventScheduleDateGroup[] → ScheduleItem[]
 * - 옵션일정·세트 매퍼는 feature-local 타입(Option) 의존 → features/events/event.mapper.ts 잔류
 */

import type {
  EventScheduleDateGroup,
  EventScheduleUnifiedDtoV1,
  ScheduleListItem,
} from '@repo/api/schedule'
import {
  isEventScheduleUnifiedDto,
  unifiedNormalRowToScheduleListItem,
  unifiedOptionRowToOptionSetSummary,
} from '@repo/api/schedule'

import type { ScheduleItem } from '@/entities/event/types'
import { formatYYYYMMDDHHMMTime } from '@/shared/lib/format'
import type { ScheduleTagType } from '@/shared/ui/schedule-tag'

/**
 * 서버 SCHEDULE_TYPE codeId / codeName → 앱 ScheduleTagType
 * api-docs SCHEDULE_TYPE / constants-architecture §5.2.4
 */
const SCHEDULE_TYPE_TO_TAG: Record<string, ScheduleTagType> = {
  // 2자 codeId
  MV: 'move',
  ML: 'meal',
  BQ: 'party',
  TR: 'tour',
  ED: 'education',
  ET: 'etc',
  RM: 'room',
  // 영문 전체 코드명
  MOVE: 'move',
  MEAL: 'meal',
  BANQUET: 'party',
  TOUR: 'tour',
  EDUCATION: 'education',
  ETC: 'etc',
  ROOM: 'room',
  // 한글 codeName
  이동: 'move',
  식사: 'meal',
  연회: 'party',
  투어: 'tour',
  교육: 'education',
  객실: 'room',
  기타: 'etc',
}

export const toScheduleTagType = (codeId: string): ScheduleTagType =>
  SCHEDULE_TYPE_TO_TAG[codeId.trim().toUpperCase()] ?? SCHEDULE_TYPE_TO_TAG[codeId.trim()] ?? 'etc'

/**
 * 서버 ScheduleListItem → 앱 ScheduleItem
 */
export const mapServerScheduleToLocal = (
  item: ScheduleListItem,
  meta?: { eventDate?: string; eventNo?: number }
): ScheduleItem => ({
  id: item.eventScheduleCode,
  eventDate: meta?.eventDate,
  eventNo: meta?.eventNo,
  eventScheduleNo: item.eventScheduleNo,
  title: item.scheduleName,
  startTime: formatYYYYMMDDHHMMTime(item.startDatetime),
  endTime: formatYYYYMMDDHHMMTime(item.endDatetime),
  location: item.arrivalPlaceName ?? item.departurePlaceName ?? '',
  departure: item.departurePlaceName ?? '',
  departureLat: item.departureLatitude ?? null,
  departureLng: item.departureLongitude ?? null,
  destination: item.arrivalPlaceName ?? '',
  arrivalLat: item.arrivalLatitude ?? null,
  arrivalLng: item.arrivalLongitude ?? null,
  optionNum: 0,
  type: toScheduleTagType(item.scheduleType),
  peopleNum: item.participantCount ?? 0,
  checkInNum: 0,
  adminNoti: item.operatorNoticeContent ?? '',
  eventNoti: item.allNoticeContent ?? '',
  // TODO(app-review): 이동 일정은 arrival guide 우선 표시 검토 — 현재는 departure 우선 fallback
  mapNoti: item.departurePlaceGuideText?.trim() || item.arrivalPlaceGuideText?.trim() || '',
  isCancel: item.cancelYn === 'Y',
})

/** 일반 일정(NORMAL·레거시)만 펼친 목록 — 옵션세트 행은 제외 */
export const flattenNormalSchedulesFromGroups = (
  groups: EventScheduleDateGroup[],
  eventNo?: number
): ScheduleItem[] => {
  const out: ScheduleItem[] = []
  for (const g of groups) {
    const eventDate = g.eventDate
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row)) {
        if (row.scheduleClassification === 'NORMAL') {
          out.push(
            mapServerScheduleToLocal(unifiedNormalRowToScheduleListItem(row), {
              eventDate,
              eventNo,
            })
          )
        }
      } else {
        out.push(mapServerScheduleToLocal(row, { eventDate, eventNo }))
      }
    }
  }
  return out
}

/**
 * 통합 OPTION 행 → 타임라인용 ScheduleItem 요약
 * optionNum 에 activeItemCount 를 채워 ScheduleCard 가 "옵션일정 N" 버튼을 렌더링할 수 있게 한다.
 */
const mapOptionRowToScheduleItem = (
  row: EventScheduleUnifiedDtoV1,
  meta?: { eventDate?: string; eventNo?: number }
): ScheduleItem => ({
  id: row.scheduleCode,
  eventDate: meta?.eventDate,
  eventNo: meta?.eventNo,
  eventScheduleNo: row.scheduleNo,
  title: row.scheduleName,
  startTime: formatYYYYMMDDHHMMTime(row.startDatetime),
  endTime: formatYYYYMMDDHHMMTime(row.endDatetime),
  location: '',
  departure: '',
  departureLat: null,
  departureLng: null,
  destination: '',
  arrivalLat: null,
  arrivalLng: null,
  optionNum: row.activeItemCount ?? 0,
  type: 'etc',
  peopleNum: row.participantCount ?? 0,
  checkInNum: 0,
  adminNoti: '',
  eventNoti: '',
  mapNoti: '',
  isCancel: false,
  optionSet: unifiedOptionRowToOptionSetSummary(row),
})

/**
 * 일반 일정(NORMAL·레거시) + 옵션세트 요약(OPTION)을 모두 포함한 타임라인 목록.
 * OPTION 행은 `optionNum = activeItemCount` 로 채워져 ScheduleCard 에서 "옵션일정 N" 버튼이 표시된다.
 */
export const flattenSchedulesWithOptionSummariesFromGroups = (
  groups: EventScheduleDateGroup[],
  eventNo?: number
): ScheduleItem[] => {
  const out: ScheduleItem[] = []
  for (const g of groups) {
    const eventDate = g.eventDate
    for (const row of g.scheduleList ?? []) {
      if (isEventScheduleUnifiedDto(row)) {
        if (row.scheduleClassification === 'NORMAL') {
          out.push(
            mapServerScheduleToLocal(unifiedNormalRowToScheduleListItem(row), {
              eventDate,
              eventNo,
            })
          )
        } else if (row.scheduleClassification === 'OPTION') {
          out.push(mapOptionRowToScheduleItem(row, { eventDate, eventNo }))
        }
      } else {
        out.push(mapServerScheduleToLocal(row, { eventDate, eventNo }))
      }
    }
  }
  return out
}
