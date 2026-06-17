import type { EventListItem } from '@repo/api/event'

import { getEventProgressBadgeVariant } from '@/entities/event/eventProgressStatusCanon'
import { type DataGridColumn } from '@/shared/components/data-grid'
import { formatYmd } from '@/shared/lib/format'
import { Badge } from '@/shared/ui/badge'

export const getSelectEventColumns = (progressLabelMap: Record<string, string>): DataGridColumn<EventListItem>[] => [
  { field: 'clientName', title: '회사명', width: 110 },
  { field: 'eventCode', title: '행사코드', width: 100 },
  { field: 'eventTitle', title: '행사명', width: 210 },
  {
    field: 'startDate',
    title: '행사기간',
    width: 180,
    cells: {
      data: (props) => {
        const { startDate, endDate } = props.dataItem
        return <span>{formatYmd(startDate)} ~ {formatYmd(endDate)}</span>
      },
    },
  },
  {
    field: 'progressStatus',
    title: '진행 상태',
    width: 80,
    cells: {
      data: (props) => {
        const { progressStatus } = props.dataItem
        return (
          <Badge variant={getEventProgressBadgeVariant(progressStatus)}>
            {progressLabelMap[progressStatus] ?? ''}
          </Badge>
        )
      },
    },
  },
]
