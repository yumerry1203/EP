import type { EventTransportScheduleListItem, TransportAssignmentStatus } from '@repo/api/event-transport'

import { type DataGridCellProps, type DataGridColumn } from '@/shared/components/data-grid'
import { timeFrom12 } from '@/shared/lib/format'
import { Badge, type BadgeVariant } from '@/shared/ui/badge'

// assignmentStatus는 공통코드 TRANSPORT_ASSIGNMENT_STATUS codeId (BF/IP/CP).
// 분기 키는 codeId로 비교하고 표시 라벨은 호출부에서 주입한 statusMap에서 조회한다.
const getStatusVariant = (s: TransportAssignmentStatus): BadgeVariant => {
  if (s === 'BF') return 'greenBorder'
  if (s === 'IP') return 'blueBorder'
  return 'disabled'
}

export const makeTransportScheduleColumns = (
  statusMap: Record<string, string>,
): DataGridColumn<EventTransportScheduleListItem>[] => [
  {
    field: 'eventScheduleCode',
    title: '일정코드',
    width: 100,
  },
  {
    field: 'scheduleCategory',
    title: '일정분류',
    width: 80,
  },
  {
    field: 'scheduleName',
    title: '일정명',
    ellipsis: true,
    width: 280,
  },
  { field: 'eventDate', title: '날짜', width: 100, readFormat: 'date' },
  {
    field: 'startDatetime',
    title: '시간',
    width: 120,
    cells: {
      data: (props: DataGridCellProps<EventTransportScheduleListItem>) => {
        const { startDatetime, endDatetime } = props.dataItem
        const period =
          startDatetime && endDatetime
            ? `${timeFrom12(startDatetime)} ~ ${timeFrom12(endDatetime)}`
            : timeFrom12(startDatetime) || ''
        return <div className="text-body-5">{period}</div>
      },
    },
  },
  {
    field: 'departurePlaceName',
    title: '출발지',
    width: 140,
    ellipsis: true,
    cells: {
      data: (props: DataGridCellProps<EventTransportScheduleListItem>) => (
        <div title={props.dataItem.departurePlaceName || undefined}>
          {props.dataItem.departurePlaceName || '-'}
        </div>
      ),
    },
  },
  {
    field: 'arrivalPlaceName',
    title: '도착지',
    width: 140,
    ellipsis: true,
    cells: {
      data: (props: DataGridCellProps<EventTransportScheduleListItem>) => (
        <div title={props.dataItem.arrivalPlaceName || undefined}>
          {props.dataItem.arrivalPlaceName || '-'}
        </div>
      ),
    },
  },
  {
    field: 'participantTargetCount',
    title: '참가 인원',
    width: 80,
  },
  {
    field: 'assignedCount',
    title: '배정 현황',
    width: 90,
    cells: {
      data: (props: DataGridCellProps<EventTransportScheduleListItem>) => (
        <div className="text-body-5">
          {props.dataItem.assignedCount} / {props.dataItem.assignTargetCount}
        </div>
      ),
    },
  },
  {
    field: 'assignmentStatus',
    title: '배정 상태',
    width: 100,
    cells: {
      data: (props: DataGridCellProps<EventTransportScheduleListItem>) => {
        const { assignmentStatus: status } = props.dataItem
        return (
          <div className="flex items-center justify-center">
            <Badge variant={getStatusVariant(status)} className="min-w-[53px] justify-center">
              {statusMap[status] ?? ''}
            </Badge>
          </div>
        )
      },
    },
  },
]
