import type { EventRoomListDtoV1 } from '@repo/api/event-room'

/**
 * 수동 배정 모달 잔여 객실 필터.
 */
export const filterRoomsForManualAssignment = (
  rooms: EventRoomListDtoV1[],
  participantGenderCodes: Array<string | null | undefined>,
): EventRoomListDtoV1[] => {
  const selectedCount = participantGenderCodes.length
  if (selectedCount === 0) return []

  // 기획 의도: 선택 인원을 한 객실에 모두 배정할 수 있는 객실만 노출
  return rooms.filter((room) => room.remainingCount >= selectedCount)
}
