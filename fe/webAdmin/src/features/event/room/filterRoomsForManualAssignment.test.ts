/**
 * 객실 수동 배정 필터 테스트.
 *
 * 기획 의도: 선택된 참가자 인원을 한 객실에 모두 배정 가능한 객실만 노출.
 */
import type { EventRoomListDtoV1 } from '@repo/api/event-room'

import { filterRoomsForManualAssignment } from './filterRoomsForManualAssignment'

const buildRoom = (overrides: Partial<EventRoomListDtoV1> = {}): EventRoomListDtoV1 => ({
  eventRoomNo: 1,
  roomName: 'A101',
  roomType: 'STANDARD',
  roomNumber: '101',
  roomCapacityCount: 4,
  assignedCount: 0,
  remainingCount: 4,
  gender: 'N',
  ...overrides,
})

describe('filterRoomsForManualAssignment', () => {
  it('선택된 참가자가 0명이면 빈 배열을 반환한다 (전부 차단)', () => {
    const rooms = [buildRoom({ remainingCount: 4 }), buildRoom({ remainingCount: 0 })]
    expect(filterRoomsForManualAssignment(rooms, [])).toEqual([])
  })

  it('잔여 인원이 선택 인원과 같은 객실은 통과한다 (경계값)', () => {
    const room = buildRoom({ remainingCount: 2 })
    expect(
      filterRoomsForManualAssignment([room], ['M', 'F'])
    ).toEqual([room])
  })

  it('잔여 인원이 선택 인원보다 적은 객실은 제외한다', () => {
    const small = buildRoom({ eventRoomNo: 1, remainingCount: 1 })
    const big = buildRoom({ eventRoomNo: 2, remainingCount: 5 })
    const result = filterRoomsForManualAssignment([small, big], ['M', 'F', 'M'])
    expect(result).toEqual([big])
  })

  it('잔여 0인 만실 객실은 제외한다', () => {
    const full = buildRoom({ remainingCount: 0 })
    expect(filterRoomsForManualAssignment([full], ['M'])).toEqual([])
  })

  it('null/undefined 성별 코드도 인원 카운트에 포함된다 (필터는 잔여수만 본다)', () => {
    const room = buildRoom({ remainingCount: 3 })
    const result = filterRoomsForManualAssignment([room], [null, undefined, 'M'])
    expect(result).toEqual([room])
  })

  it('빈 객실 입력은 빈 배열', () => {
    expect(filterRoomsForManualAssignment([], ['M'])).toEqual([])
  })

  it('잔여수가 다른 여러 객실 중 충분한 것만 남긴다', () => {
    const r1 = buildRoom({ eventRoomNo: 1, remainingCount: 4 })
    const r2 = buildRoom({ eventRoomNo: 2, remainingCount: 2 })
    const r3 = buildRoom({ eventRoomNo: 3, remainingCount: 1 })
    const result = filterRoomsForManualAssignment([r1, r2, r3], ['M', 'F'])
    expect(result.map((r) => r.eventRoomNo)).toEqual([1, 2])
  })
})
