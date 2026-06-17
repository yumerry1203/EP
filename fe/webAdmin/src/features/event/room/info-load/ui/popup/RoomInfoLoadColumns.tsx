import type { EventRoomStayListDtoV1 } from '@repo/api/event-room'

import type { DataGridColumn } from '@/shared/components/data-grid'

/** 「등록된 객실 정보 불러오기」 그리드 컬럼 — 잔여 객실 = roomCount - assignedCount (클라이언트 계산) */
export const ROOM_INFO_LOAD_COLUMNS: DataGridColumn<EventRoomStayListDtoV1>[] = [
  {
    field: 'stayDate',
    title: '일정',
    width: 120,
    readFormat: 'date',
  },
  {
    field: 'roomCount',
    title: '전체 객실 수',
    width: 120,
    readFormat: 'number',
  },
  {
    field: 'roomCount',
    title: '잔여 객실',
    width: 120,
    cell: ({ dataItem }) => Math.max(dataItem.roomCount - dataItem.assignedCount, 0),
  },
]
