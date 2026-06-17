/**
 * 라우트 세그먼트 `/(app)/events/[id]/schedule/[scheduleId]/...`
 *
 * 일정 데이터는 `eventCode`만으로 조회한다(`useEventSchedule`). `[scheduleId]`는
 * 하위 화면(옵션·일정 상세) URL을 잇기 위한 **자리표시자(목업)** 이며, 현재는 서버 그룹 ID와 무관하다.
 * 향후 API·라우팅 스펙이 확정되면 서버에서 내려주는 ID 등으로 교체하거나 경로 구조를 조정한다.
 *
 * features 간 cross-import 방지 위해 entities 위치 (features/events, features/today 양쪽 사용).
 */
export const EVENT_SCHEDULE_ROUTE_SEGMENT = 'list'
