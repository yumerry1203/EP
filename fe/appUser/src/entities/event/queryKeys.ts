/** events 도메인 queryKey 상수 — invalidate 일관성 보장 */

export const EVENTS_QUERY_KEY_BASE = ['events'] as const
export const eventsDetailQueryKey = (id: string | undefined) => ['events', 'detail', id] as const
/** 원시 일정 그룹 — 일정 평탄화·옵션 목록이 공유 */
export const eventsScheduleDataQueryKey = (eventCode: string) =>
  ['events', eventCode, 'schedule-data'] as const
export const eventsInfiniteQueryKey = (tabKey: string) =>
  ['events', 'list', 'infinite', tabKey] as const
/**
 * TODAY 탭·행사일정상세 공유 — 날짜별 getToday 캐시 키.
 * features/today/useGetToday 와 entities/event/useEventTodayExtras 가 공유한다.
 * - timestamp: YYYYMMDDHHMM (선택 날짜의 정오 기준)
 * - eventCode: 현재 진행중 행사 (case 1)
 */
export const todayByDateQueryKey = (timestamp: string, eventCode: string) =>
  ['today', 'by-date', eventCode, timestamp] as const
export const eventsParticipantSelfQueryKey = (
  eventCode: string | undefined,
  userCode: string | undefined
) => ['events', 'participant-self', eventCode, userCode] as const
export const eventsParticipantDetailQueryKey = (
  eventCode: string | undefined,
  userClientNo: number | undefined
) => ['events', 'participant-detail', eventCode, userClientNo] as const
export const eventsUniformSettingQueryKey = (eventCode: string | undefined) =>
  ['events', 'uniform-setting', eventCode] as const

/** 인원 체크 페이지 — 일정 단위 참가자 + 체크인 여부 목록 */
export const eventsCheckInListQueryKey = (scheduleCode: string | undefined) =>
  ['events', 'check-in', 'list', scheduleCode] as const
/** 옵션 일정 인원 체크 — 옵션 아이템 단위 응답자/미응답자/요약 */
export const eventsOptionCheckInQueryKey = (optionScheduleItemNo: number | undefined) =>
  ['events', 'check-in', 'option', optionScheduleItemNo] as const

/** 일정 등록 참가자 목록 — 인원 정보 페이지 (운영자 전용) */
export const eventsScheduleParticipantsQueryKey = (eventScheduleCode: string | undefined) =>
  ['events', 'schedule-participants', eventScheduleCode] as const
