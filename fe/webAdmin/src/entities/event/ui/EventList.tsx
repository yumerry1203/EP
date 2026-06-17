import React, { useMemo } from 'react'

import { SelectBox } from '@/shared/components/combobox'
import type { DataGridPageChangeEvent } from '@/shared/components/data-grid'
import { DataGrid } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'

import { type EventRow,getEventColumns } from './EventListColumns'
interface EventListProps {
  data: EventRow[]
  /** 서버 total — 없으면 `data.length` 표시 */
  totalCount?: number
  /** 재조회 중(페이지·필터 등) — `useQuery`의 `isFetching` 권장 */
  isGridLoading?: boolean
  progressLabelMap: Record<string, string>
  onClickSchedule: (row: EventRow) => void
  onClickMembers: (row: EventRow) => void
  onClickDelete: (row: EventRow) => void
  onClickCancel: (row: EventRow) => void
  onClickEdit: (row: EventRow) => void
  pageNum: number
  pageSize: number
  onPageChange: (event: DataGridPageChangeEvent) => void
  onPageSizeChange: (value: string | number) => void
}

const EventList = ({
  data,
  totalCount,
  isGridLoading,
  progressLabelMap,
  onClickSchedule,
  onClickMembers,
  onClickDelete,
  onClickCancel,
  onClickEdit,
  pageNum,
  pageSize,
  onPageChange,
  onPageSizeChange,
}: EventListProps) => {
  const resultCount = totalCount ?? data.length
  const skip = (pageNum - 1) * pageSize
  const columns = useMemo(
    () =>
      getEventColumns({
        progressLabelMap,
        onClickSchedule,
        onClickMembers,
        onClickDelete,
        onClickCancel,
        onClickEdit,
      }),
    [progressLabelMap, onClickSchedule, onClickMembers, onClickDelete, onClickCancel, onClickEdit]
  )

  return (
    <div className="mt-10">
      <div className="flex justify-between items-end mb-4">
        <div className="flex flex-wrap items-center gap-x-1 text-body-4 text-gray-3">
          <span>조회 결과</span>
          <span className="text-primary text-body-3">{resultCount}</span>
          <span>건</span>
        </div>
        <SelectBox
          items={PAGE_SIZE_OPTIONS}
          value={pageSize.toString()}
          onChange={onPageSizeChange}
          width="w-[140px]"
          size="sm"
        />
      </div>
      <DataGrid<EventRow>
        data={data}
        columns={columns}
        pageable
        sortable
        pageSize={pageSize}
        totalCount={totalCount}
        skip={skip}
        onPageChange={onPageChange}
        isLoading={isGridLoading}
        borderless
        overflowVisible
      >
        <DataGridEmpty type="calendar"/>
      </DataGrid>
    </div>
  )
}

EventList.displayName = "EventList"

export const EventListMemo = React.memo(EventList)
EventListMemo.displayName = "EventListMemo"
