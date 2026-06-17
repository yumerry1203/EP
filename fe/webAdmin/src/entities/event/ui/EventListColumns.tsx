import type { EventListDto } from '@repo/api/event'

import { getEventProgressBadgeVariant } from '@/entities/event/eventProgressStatusCanon'
import { type DataGridCellProps, type DataGridColumn } from '@/shared/components/data-grid'
import { formatDate } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'

/** 전체 행사 조회 그리드 행 — 서버 `EventListDto` 그대로 사용 */
export type EventRow = EventListDto

type EventListColumnHandlers = {
  progressLabelMap: Record<string, string>
  onClickSchedule: (row: EventRow) => void
  onClickMembers: (row: EventRow) => void
  onClickDelete: (row: EventRow) => void
  onClickCancel: (row: EventRow) => void
  onClickEdit: (row: EventRow) => void
}

export const getEventColumns = (handlers: EventListColumnHandlers): DataGridColumn<EventRow>[] => [
  {
    field: 'eventCode',
    title: '행사코드',
    width: 120,
  },
  {
    field: 'eventTitle',
    title: '행사명',
    width: 400,

    ellipsis: true,
    cells: {
      data: (props: DataGridCellProps<EventRow>) => {
        const { dataItem } = props
        const ps = dataItem.progressStatus
        const label = handlers.progressLabelMap[ps] ?? ''
        return (
          <div className="flex justify-start gap-5 text-body-1">
            <Badge variant={getEventProgressBadgeVariant(ps)} className="w-[53px] justify-center">
              {label}
            </Badge>
            <div
              className="overflow-hidden overflow-clip text-ellipsis whitespace-nowrap"
              title={dataItem.eventTitle || undefined}
            >
              {dataItem.eventTitle}
            </div>
          </div>
        )
      },
    },
  },
  {
    field: 'startDate',
    title: '행사기간',
    width: 200,
    cells: {
      data: (props: DataGridCellProps<EventRow>) => {
        const { dataItem } = props
        const start = formatDate.dottedDate(dataItem.startDate)
        const end = formatDate.dottedDate(dataItem.endDate)
        const period = start !== '-' && end !== '-' ? `${start} ~ ${end}` : (start !== '-' ? start : end)
        return (
          <div className="flex justify-start items-center gap-2 text-body-5 text-gray-3 whitespace-nowrap">
            <img src="/images/icons/icon_clock.svg" alt="기간 아이콘" />
            {period}
          </div>
        )
      },
    },
  },
  {
    field: 'eventLocation',
    title: '장소',
    width: 280,
    ellipsis: true,
    cells: {
      data: (props: DataGridCellProps<EventRow>) => (
        <span
          className="block overflow-hidden overflow-clip text-ellipsis whitespace-nowrap text-body-5 text-gray-3"
          title={props.dataItem.eventLocation || undefined}
        >
          {props.dataItem.eventLocation ?? ''}
        </span>
      ),
    },
  },
  {
    field: 'eventCode',
    title: '기능',
    // 행 버튼 최대 5개(일정·인원·수정·삭제·취소) 기준 폭 — 셀 패딩 px-[13px] 포함
    width: 280,
    cells: {
      data: (props: DataGridCellProps<EventRow>) => {
        const row = props.dataItem
        // 노출 조건은 서버 EventListDto 플래그가 SSOT (권한·진행상태·연결데이터를 서버가 계산)
        const actionButtons = [
          { key: 'schedule', label: '일정', show: true, onClick: () => handlers.onClickSchedule(row) },
          { key: 'members', label: '인원', show: true, onClick: () => handlers.onClickMembers(row) },
          { key: 'edit', label: '수정', show: row.modifyAvailableYn === 'Y', onClick: () => handlers.onClickEdit(row) },
          { key: 'delete', label: '삭제', show: row.deleteAvailableYn === 'Y', onClick: () => handlers.onClickDelete(row) },
          { key: 'cancel', label: '취소', show: row.cancelAvailableYn === 'Y', onClick: () => handlers.onClickCancel(row) },
        ] as const

        return (
          <div className="flex justify-center gap-1">
            {actionButtons
              .filter((button) => button.show)
              .map((button) => (
                <Button
                  key={button.key}
                  variant="border"
                  size="sm"
                  className="whitespace-nowrap"
                  onClick={button.onClick}
                >
                  {button.label}
                </Button>
              ))}
          </div>
        )
      },
    },
  },
]
