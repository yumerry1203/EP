import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
  TransportType,
} from '@repo/api/event-transport'

// ─── Boarding Deadline 응답 → 폼 minutes 복원 ────────────────────────────────

/**
 * API / 재사용 목록 응답 → 폼 `boardingDeadlineMinutes`.
 * 서버가 `boardingDeadlineMinutes` 를 직접 제공하므로 그대로 반환.
 * null 반환 시 RHF v7 undefined 폴백 회피를 위해 null 유지.
 */
export const resolveBoardingMinutesForForm = (
  item: Pick<EventTransportListItem, 'boardingDeadlineMinutes'>,
): number | null => item.boardingDeadlineMinutes ?? null

/**
 * 그리드 상단과 동일한 `getEventTransportScheduleList` 응답(일정 목록·각 `transportList`)에서
 * 기존 정보 불러오기 후보를 만든다. 수정 모드에서는 `excludeEventTransportNo`로 자기 자신을 제외한다.
 */
export const listReusableTransportsFromSchedules = (
  schedules: EventTransportScheduleListItem[],
  transportType: TransportType,
  excludeEventTransportNo?: number,
): EventTransportListItem[] =>
  schedules.flatMap((s) => s.transportList ?? []).filter((t) => {
    if (t.transportType !== transportType) return false
    if (excludeEventTransportNo !== undefined && t.eventTransportNo === excludeEventTransportNo) {
      return false
    }
    return true
  })
