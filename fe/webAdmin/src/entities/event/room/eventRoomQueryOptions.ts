/**
 * 객실 배정 도메인 조회 캐시 — 배정·삭제 mutation 후
 * `features/event/room/queryKeys.invalidateRoomAssignmentDomainQueries`로 무효화한다.
 * 모달 재마운트 시 페이지 루프 재fetch를 줄이기 위한 staleTime.
 */
export const EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS = 60_000 as const
