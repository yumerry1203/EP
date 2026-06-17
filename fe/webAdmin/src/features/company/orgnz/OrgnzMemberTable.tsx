import type { OrgnzMemberItem } from '@repo/api/orgnz'
import { useCallback } from 'react'

import { DataGrid, type DataGridHeaderSelectionChangeEvent, type DataGridPageChangeEvent, type DataGridSelectionChangeEvent } from '@/shared/components/data-grid'

import { ORGNZ_MEMBER_COLUMNS } from './OrgnzMemberTableColumns'

interface OrgnzMemberTableProps {
  pageSize: number
  /** 서버 페이지네이션: 현재 구간 시작(0-based offset). `totalCount`(DataGrid)와 함께 사용. */
  skip: number
  totalCount: number
  members?: OrgnzMemberItem[]
  selectedIds?: Set<string>
  onSelectedIdsChange?: (ids: string[]) => void
  onPageChange?: (event: DataGridPageChangeEvent) => void
  isLoading?: boolean
}

export const OrgnzMemberTable = ({
  pageSize,
  skip,
  totalCount,
  members = [],
  selectedIds,
  onSelectedIdsChange,
  onPageChange,
  isLoading = false,
}: OrgnzMemberTableProps) => {
  const handleSelectionChange = useCallback(
    (event: DataGridSelectionChangeEvent<OrgnzMemberItem>) => {
      onSelectedIdsChange?.(event.selectedRows.map((r) => String(r.userClientNo)))
    },
    [onSelectedIdsChange]
  )

  const handleHeaderSelectionChange = useCallback(
    (event: DataGridHeaderSelectionChangeEvent) => {
      const ids = event.checked ? members.map((m) => String(m.userClientNo)) : []
      onSelectedIdsChange?.(ids)
    },
    [onSelectedIdsChange, members]
  )

  return (
    <DataGrid
      className="min-h-0 flex-1"
      data={members}
      columns={ORGNZ_MEMBER_COLUMNS}
      pageable
      pageSize={pageSize}
      totalCount={totalCount}
      skip={skip}
      selectable
      // userClientNo: number — 행/선택 동기화는 String(userClientNo)로 맞춤(DataGrid·상위 Set<string>·handler 일관)
      dataItemKey="userClientNo"
      selectedKeys={selectedIds}
      borderless
      emptyNoBorder
      isLoading={isLoading}
      onPageChange={onPageChange}
      onSelectionChange={handleSelectionChange}
      onHeaderSelectionChange={handleHeaderSelectionChange}
    />
  )
}

OrgnzMemberTable.displayName = 'OrgnzMemberTable'
