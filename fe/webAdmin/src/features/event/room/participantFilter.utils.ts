import type { EventRoomAssignmentSearchDto } from '@repo/api/event-room'

import type { MemberListFilterValues } from '@/features/event/participantFilter'
import type { ParticipantSearchField } from '@/features/event/room/types'

/**
 * MemberListFilterValues → useGetEventRoomAssignmentList params
 * - 배정 상태(`assignment: 'all' | RoomAssignmentStatus[]`): 'all' 은 미전송(서버 전체),
 *   배열은 그대로 `assignmentStatusList` 로 OR 결합 전송
 * - 행사권한/성별: 'all' 또는 null 은 미전송
 * - 직급/직책: 빈 문자열은 미전송, 필드명이 서버 명(`officePosition`·`officeDuty`)과 동일
 * - 조직(`organizationIds: string[]`): OpenAPI 단일 `orgnzNo` 만 지원 → 길이==1 일 때만 전송,
 *   다중 선택은 서버 응답 DTO 에 `orgnzNo` 없어 클라이언트 후처리도 불가 (UX trade-off)
 *
 * 위치: features/event/room/ root (ARCHITECTURE §2.B — ui/ 폴더는 UI 컴포넌트 전용)
 */
export const mapFilterToHookParams = (filter: MemberListFilterValues) => {
  const assignmentStatusList =
    filter.assignment === 'all' || filter.assignment.length === 0 ? undefined : filter.assignment

  return {
    ...(assignmentStatusList ? { assignmentStatusList } : {}),
    ...(filter.eventRole && filter.eventRole !== 'all' ? { eventRole: filter.eventRole } : {}),
    ...(filter.gender && filter.gender !== 'all' ? { gender: filter.gender } : {}),
    ...(filter.officePosition ? { officePosition: filter.officePosition } : {}),
    ...(filter.officeDuty ? { officeDuty: filter.officeDuty } : {}),
    ...(filter.organizationIds.length === 1
      ? { orgnzNo: Number(filter.organizationIds[0]) }
      : {}),
  }
}

/**
 * 키워드 입력값 → `searchList` (서버 OR 결합).
 * - participantName → NICKNAME equals (PII hash, 서버 정책)
 * - roomNumber → ROOM_NUMBER LIKE
 * - roomName → ROOM_NAME LIKE
 * 빈 키워드는 undefined 반환 (호출부에서 spread 가드)
 */
export const buildParticipantSearchList = (
  searchField: ParticipantSearchField,
  keyword: string,
): EventRoomAssignmentSearchDto[] | undefined => {
  const q = keyword.trim()
  if (!q) return undefined
  if (searchField === 'participantName') {
    return [{ searchKey: 'NICKNAME', searchValue: q, searchType: 'E' }]
  }
  if (searchField === 'roomNumber') {
    return [{ searchKey: 'ROOM_NUMBER', searchValue: q, searchType: 'L' }]
  }
  return [{ searchKey: 'ROOM_NAME', searchValue: q, searchType: 'L' }]
}
