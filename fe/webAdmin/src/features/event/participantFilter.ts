import type { EventRole } from '@repo/api/event-participant'
import type { RoomAssignmentStatus } from '@repo/api/event-room'

/** 객실 배정 상태 키 — 서버 `RoomAssignmentStatus`(`'N' | 'T' | 'C'`) */
export type MemberListAssignmentKey = RoomAssignmentStatus

export interface MemberListFilterValues {
  assignment: 'all' | MemberListAssignmentKey[]
  eventRole: 'all' | EventRole | null
  gender: 'all' | 'M' | 'F' | null
  organizationIds: string[]
  officePosition: string
  officeDuty: string
}

export const DEFAULT_MEMBER_LIST_FILTER: MemberListFilterValues = {
  assignment: [],
  eventRole: null,
  gender: null,
  organizationIds: [],
  officePosition: '',
  officeDuty: '',
}
