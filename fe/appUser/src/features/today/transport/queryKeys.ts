/** today/transport 도메인 queryKey 상수 */

export const TRANSPORT_SCHEDULE_QUERY_KEY_BASE = ['today', 'transport'] as const

/** 교통 일정 목록 캐시 base — 날짜별 캐시 전체 스캔(getQueriesData)용 */
export const TRANSPORT_SCHEDULE_LIST_QUERY_KEY_BASE = ['today', 'transport', 'schedule'] as const

/** 날짜(ymd)별 교통 일정 — 날짜 탭마다 getToday(transportOnlyYn) 호출 단위로 캐시 */
export const transportScheduleListQueryKey = (
  eventCode: string | undefined,
  ymd: string | undefined
) => ['today', 'transport', 'schedule', eventCode, ymd] as const

export const transportAssignmentListQueryKey = (
  eventCode: string | undefined,
  eventScheduleNo: number | undefined,
  eventTransportNo: number | undefined
) => ['today', 'transport', 'assignment', eventCode, eventScheduleNo, eventTransportNo] as const
