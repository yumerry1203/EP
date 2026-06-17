import type {
  EventRoomAssignmentListDtoV1,
  EventRoomDashboardResponseV1,
  EventRoomListDtoV1,
  EventRoomStayListDtoV1,
} from '@repo/api/event-room'
import type { PageResponse } from '@repo/api/types'

import { addDaysYmd } from './factories/dateFactory'
import { paginateList } from './factories/pageFactory'
import { MOCK_PEOPLE } from './mockPeoplePool'
import { MOCK_PRIMARY_EVENT_CODE } from './constants'

const STAY_DATES = ['20260601', '20260602', '20260603']

export const mockRoomStayList: EventRoomStayListDtoV1[] = STAY_DATES.map((stayDate, i) => ({
  eventRoomStayNo: 5001 + i,
  stayDate,
  roomCount: 12,
  assignedCount: 8 + i,
}))

const ROOM_TYPES = ['싱글', '더블', '트윈', '스위트']
const GENDERS = ['M', 'F', 'X', 'N'] as const

export const mockRoomListItems: EventRoomListDtoV1[] = Array.from({ length: 12 }, (_, i) => ({
  eventRoomNo: 6001 + i,
  roomName: `${i + 1}호`,
  roomType: ROOM_TYPES[i % ROOM_TYPES.length],
  roomNumber: `${100 + i}`,
  roomCapacityCount: i % 3 === 0 ? 1 : 2,
  assignedCount: i % 4 === 0 ? 0 : i % 3 === 0 ? 1 : 2,
  remainingCount: i % 4 === 0 ? (i % 3 === 0 ? 1 : 2) : 0,
  gender: GENDERS[i % GENDERS.length],
}))

export const getMockRoomListPage = (
  pageNum = 1,
  pageSize = 20
): PageResponse<EventRoomListDtoV1> => paginateList(mockRoomListItems, pageNum, pageSize)

export const mockRoomDashboard: EventRoomDashboardResponseV1 = {
  totalRoomCount: 12,
  fullRoomCount: 4,
  remainingRoomCount: 8,
  totalParticipantCount: 45,
  unassignedCount: 8,
  tempAssignedCount: 5,
  confirmedAssignedCount: 32,
}

const ASSIGNMENT_STATUSES = ['N', 'T', 'C'] as const

export const mockRoomAssignmentItems: EventRoomAssignmentListDtoV1[] = MOCK_PEOPLE.slice(
  0,
  40
).map((p, i) => ({
  userClientNo: p.userClientNo,
  userCode: p.userCode,
  nickname: p.nickname,
  gender: p.gender,
  eventRole: p.eventRole,
  departmentName: p.orgnzName,
  officePosition: p.officePosition,
  officeDuty: p.officeDuty,
  roomName: i % 4 === 0 ? null : `${(i % 12) + 1}호`,
  roomInfo: i % 4 === 0 ? null : ROOM_TYPES[i % ROOM_TYPES.length],
  assignmentStatus: ASSIGNMENT_STATUSES[i % 3],
}))

export const getMockRoomAssignmentPage = (
  pageNum = 1,
  pageSize = 20
): PageResponse<EventRoomAssignmentListDtoV1> =>
  paginateList(mockRoomAssignmentItems, pageNum, pageSize)

export const getMockRoomStayList = (_eventCode?: string): EventRoomStayListDtoV1[] => {
  void _eventCode
  return mockRoomStayList
}

/** stayDate 기준 mock — PRIMARY 행사 3일 숙박 */
export const resolveMockStayDate = (eventCode?: string): string => {
  void eventCode
  return STAY_DATES[0]
}

export { MOCK_PRIMARY_EVENT_CODE, addDaysYmd }
