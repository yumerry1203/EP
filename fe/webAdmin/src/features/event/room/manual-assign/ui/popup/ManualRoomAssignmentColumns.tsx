import type {
  EventRoomAssignmentListDtoV1,
  EventRoomListDtoV1,
  EventRoomListGenderCode,
} from '@repo/api/event-room'

import { formatRoomListGenderLabel } from '@/entities/event/room/formatRoomListGenderLabel'
import type { RoomPreAssignedParticipantRow } from '@/features/event/room/types'
import { type DataGridColumn } from '@/shared/components/data-grid'
import { Button } from '@/shared/ui/button'

/** 직급/직책은 codeId 2개를 한 칸에 합쳐 단일 readFormat 불가 → 공통코드 map 주입 팩토리.
 *  (preAssignedRows·구성원 검색과 동일하게 codeId → codeName 치환) */
export const buildParticipantColumns = (
  officePositionMap: Record<string, string>,
  officeDutyMap: Record<string, string>
): DataGridColumn<EventRoomAssignmentListDtoV1>[] => [
  { field: 'userCode', title: '구성원 코드', width: 95 },
  { field: 'nickname', title: '참가자명(별명)', width: 115, ellipsis: true },
  { field: 'gender', title: '성별', width: 58, readFormat: 'GENDER' },
  { field: 'eventRole', title: '행사 권한', width: 80, ellipsis: true, readFormat: 'EVENT_ROLE' },
  { field: 'departmentName', title: '조직', width: 80, ellipsis: true },
  {
    field: 'officePosition',
    title: '직급 / 직책',
    width: 118,
    ellipsis: true,
    cells: {
      data: (props) => {
        const { dataItem } = props
        const rank = dataItem?.officePosition
          ? (officePositionMap[dataItem.officePosition] ?? '')
          : ''
        const duty = dataItem?.officeDuty ? (officeDutyMap[dataItem.officeDuty] ?? '') : ''
        const rankDuty = `${rank} / ${duty}`
        return <span title={rankDuty}>{rankDuty}</span>
      },
    },
  },
  {
    field: 'assignmentStatus',
    title: '배정 상태',
    width: 100,
    readFormat: 'ROOM_ASSIGNMENT_STATUS',
  },
]

const REMAINING_COLUMNS_BASE: DataGridColumn<EventRoomListDtoV1>[] = [
  { field: 'roomName', title: '객실명', width: 170, ellipsis: true },
  { field: 'roomType', title: '객실유형', width: 120, ellipsis: true },
  { field: 'roomNumber', title: '객실번호', width: 80 },
  {
    field: 'assignedCount',
    title: '배정/인원',
    width: 120,
    cells: {
      data: (props) => {
        const { dataItem } = props
        return <>{`${dataItem?.assignedCount ?? 0} / ${dataItem?.roomCapacityCount ?? 0}`}</>
      },
    },
  },
  {
    field: 'gender',
    title: '성별',
    width: 80,
    cells: {
      data: (props) => (
        <>{formatRoomListGenderLabel(props.dataItem?.gender as EventRoomListGenderCode)}</>
      ),
    },
  },
  { field: 'preAssignedAction', title: '기배정 인원', width: 110 },
]

export const PRE_ASSIGNED_COLUMNS: DataGridColumn<RoomPreAssignedParticipantRow>[] = [
  { field: 'name', title: '참가자명(별명)', width: 150, ellipsis: true },
  { field: 'rankDuty', title: '직급/직책', width: 140, ellipsis: true },
  { field: 'subOrgName', title: '하위조직명', width: 170, ellipsis: true },
]

export const buildRemainingColumnsWithAction = (
  onShowPreAssigned: (room: EventRoomListDtoV1) => void
): DataGridColumn<EventRoomListDtoV1>[] =>
  REMAINING_COLUMNS_BASE.map((column) => {
    if (column.field !== 'preAssignedAction') return column
    return {
      ...column,
      cell: ({ dataItem }: { dataItem: EventRoomListDtoV1 }) => (
        <Button
          type="button"
          variant="common"
          size="sm"
          className="h-7 border-input px-3 py-1 hover:border-input"
          onClick={() => onShowPreAssigned(dataItem)}
        >
          보기
        </Button>
      ),
    }
  })
