/**
 * event 도메인 공유 매퍼 — features 간 cross-import 방지 목적으로 entities 에 위치
 *
 * features/events/event.mapper.ts 의 나머지 매퍼(일정·옵션) 는 feature-local 로 잔류.
 */

import type { EventDetailItem, EventListItem } from '@repo/api/event'
import type { ParticipationStatusCode } from '@repo/api/event-participant'

import type { AttendanceStatus, Event } from '@/entities/event/types'
import { formatDateRange } from '@/shared/lib/format'

/**
 * POST /event/getEventList 행 → entities Event (라우트 id = eventCode)
 */
export const mapEventListItemToEvent = (item: EventListItem): Event => ({
  id: item.eventCode,
  eventNo: item.eventNo,
  name: item.eventTitle,
  schedule: formatDateRange(item.startDate, item.endDate),
  startDate: item.startDate,
  endDate: item.endDate,
  location: item.eventLocation,
  status: item.progressStatus,
  isScheduleShared: item.scheduleShareYn === 'Y',
})

/**
 * POST /event/getEvent 응답 → entities Event
 */
export const mapEventDetailToEvent = (detail: EventDetailItem): Event => ({
  id: detail.eventCode,
  // eventNo 없음 — getEvent 응답에 미포함(실측 2026-06-12, 목록 행에만 존재). 기존에도 항상 undefined.
  name: detail.eventTitle,
  schedule: formatDateRange(detail.startDate, detail.endDate),
  startDate: detail.startDate,
  endDate: detail.endDate,
  location: detail.eventLocation,
  status: detail.progressStatus,
  eventDescription: detail.eventDescription,
  staffContactList: detail.staffContactList,
  eventDeadlineDate: detail.eventDeadlineDate,
})

/**
 * getEvent 응답의 본인 `participationStatus` · PARTICIPATION_STATUS (`@repo/api/event`)
 *
 * - `P` PARTICIPATING → accepted
 * - `NP` NOT_PARTICIPATING → declined
 * - `W` WAITING → pending (api-docs auth-process §12.3)
 * - `L` 타입에만 존재(레거시/내부) — 앱에서는 미결정과 동일하게 pending
 */
export const participationServerToAttendance = (
  code: ParticipationStatusCode | string | null | undefined
): AttendanceStatus | undefined => {
  if (code == null || code === '') return undefined
  if (code === 'P') return 'accepted'
  if (code === 'NP') return 'declined'
  return 'pending'
}
