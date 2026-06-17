import type {
  EventTransportScheduleListItem,
  GetEventTransportScheduleListRequest,
} from '@repo/api/event-transport'
import { useCodeList } from '@repo/common-code'
import { useCallback, useMemo } from 'react'

import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

import { AccordionContents } from './AccordionContents'
import { makeTransportScheduleColumns } from './list/ui/TransportListColumns'
import { useTransportScheduleList } from './list/useTransportScheduleList'
import { TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS } from './queryKeys'

/** `data?.list ?? []`의 `[]`를 매 렌더 새로 만들면 하위 accordion·카드가 전부 props 변경으로 리렌더됨 */
const EMPTY_SCHEDULE_ROWS: EventTransportScheduleListItem[] = []

interface TransportManageProps {
  filters?: Omit<GetEventTransportScheduleListRequest, 'eventCode'>
  searchSeq?: number
}

export const TransportManage = ({
  filters = TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS,
  searchSeq = 0,
}: TransportManageProps) => {
  const { data, isLoading } = useTransportScheduleList(filters, searchSeq)
  const { map: assignmentStatus } = useCodeList('TRANSPORT_ASSIGNMENT_STATUS')
  const columns = useMemo(() => makeTransportScheduleColumns(assignmentStatus), [assignmentStatus])

  const scheduleList = data?.list ?? EMPTY_SCHEDULE_ROWS

  const renderExpandedContent = useCallback(
    (row: EventTransportScheduleListItem) => (
      <AccordionContents
        eventScheduleNo={row.eventScheduleNo}
        schedule={row}
        eventScheduleListForReuse={scheduleList}
      />
    ),
    [scheduleList],
  )

  return (
    <div>
      <div className="mt-10">
        <div className="flex justify-between items-end mb-4">
          <div className="flex items-center text-body-4 text-gray-3">
            <span>조회 결과</span>
            <span className="text-primary text-body-3 ml-2">{data?.totalCount ?? 0}</span>
            <span>건</span>
          </div>
        </div>
        <DataGrid
          data={scheduleList}
          columns={columns}
          dataItemKey="eventScheduleNo"
          pageable
          sortable
          accordion
          pageSize={DEFAULT_PAGE_SIZE}
          borderless
          overflowVisible
          isLoading={isLoading}
          renderExpandedContent={renderExpandedContent}
        >
          <DataGridEmpty type="transport" />
        </DataGrid>
      </div>
    </div>
  )
}

TransportManage.displayName = 'TransportManage'
