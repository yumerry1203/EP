import type { EventParticipantListDtoV1 } from '@repo/api/event-participant'
import React, { useCallback } from 'react'

import { SelectBox } from '@/shared/components/combobox'
import {
  DataGrid,
  type DataGridHeaderSelectionChangeEvent,
  type DataGridPageChangeEvent,
  type DataGridSelectionChangeEvent,
} from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { Button } from '@/shared/ui/button'

import { MEMBER_COLUMNS_STATIC } from './MemberListColumns'

// ─── Selection API (provided by features/event/member/list/useMemberListSelection) ─

interface MemberListSelectionProps {
  selectedIds: Set<string>
  bulkStatusValue: string
  bulkRoleValue: string
  selectedUserClientNos: number[]
  handleSelectionChange: (event: DataGridSelectionChangeEvent<EventParticipantListDtoV1>) => void
  handleHeaderSelectionChange: (event: DataGridHeaderSelectionChangeEvent) => void
  handlePageChange: (event: DataGridPageChangeEvent) => void
  handleBulkStatusChange: (value: string) => void | Promise<void>
  handleBulkRoleChange: (value: string) => void | Promise<void>
  handleCancelInvite?: () => void | Promise<void>
}

// ─── Props ────────────────────────────────────────────────────────────────────

interface MemberListProps {
  data: EventParticipantListDtoV1[]
  /** 서버 사이드 페이지네이션 */
  totalCount?: number
  pageNum?: number
  pageSize?: number
  onPageSizeChange?: (pageSize: number) => void
  isLoading?: boolean
  /** 단체복 일괄 변경 콜백 — feature 레이어에서 mutation 처리 */
  onBulkUniformChange?: (uniformOptionNo: number, userClientNos: number[]) => void
  /** 참가 상태 옵션 — features 레이어에서 useCodeList('PARTICIPATION_STATUS')로 주입 */
  bulkStatusOptions?: Array<{ value: string; label: string }>
  /** 행사 권한 옵션 */
  eventRoleOptions?: Array<{ value: string; label: string }>
  /** 단체복 옵션 */
  uniformOptions?: Array<{ value: string; label: string }>
  showBulkUniformChange?: boolean
  /** 선택·일괄변경·페이지 전환 상태 — useMemberListSelection 훅에서 제공 */
  selection: MemberListSelectionProps
}

// ─── Component ────────────────────────────────────────────────────────────────

const MemberList = ({
  data,
  totalCount,
  pageNum = 1,
  pageSize,
  onPageSizeChange,
  onBulkUniformChange,
  isLoading,
  bulkStatusOptions = [],
  eventRoleOptions = [],
  uniformOptions = [],
  showBulkUniformChange = false,
  selection,
}: MemberListProps) => {
  const isServerPaging = totalCount !== undefined
  const memberPageSizeOptions = PAGE_SIZE_OPTIONS
  const hasSelection = selection.selectedIds.size > 0

  const handlePageSizeChange = useCallback(
    (value: string) => {
      onPageSizeChange?.(Number(value))
    },
    [onPageSizeChange]
  )

  return (
    <div className="mt-[60px]">
      <div className="mt-4 flex items-center justify-between rounded-t-xl border border-b-0 border-input bg-disabled px-6 py-4">
        <div className="flex shrink-0 flex-nowrap items-center gap-2">
          <div className="mr-8 flex items-center text-body-4 text-gray-3">
            <span>조회 결과</span>
            <span className="ml-2 text-body-3 text-primary">{totalCount ?? data.length}</span>
            <span>건</span>
          </div>
          <SelectBox
            items={bulkStatusOptions}
            value={selection.bulkStatusValue}
            onChange={selection.handleBulkStatusChange}
            placeholder="참가 상태 변경"
            width="w-[134px]"
            size="sm"
            className="disabled:!bg-white"
            disabled={!hasSelection}
          />
          <SelectBox
            items={eventRoleOptions}
            value={selection.bulkRoleValue}
            onChange={selection.handleBulkRoleChange}
            placeholder="행사 권한 변경"
            width="w-[134px]"
            size="sm"
            className="disabled:!bg-white"
            disabled={!hasSelection}
          />

          {showBulkUniformChange && (
            <SelectBox
              items={uniformOptions}
              value=""
              onChange={(value) =>
                onBulkUniformChange?.(Number(value), selection.selectedUserClientNos)
              }
              placeholder="단체복 변경"
              width="w-[134px]"
              size="sm"
              className="disabled:!bg-white"
              disabled={!hasSelection || uniformOptions.length === 0}
            />
          )}

          {selection.handleCancelInvite && (
            <Button
              variant="secondary"
              size="sm"
              disabled={!hasSelection}
              onClick={selection.handleCancelInvite}
            >
              초대 철회
            </Button>
          )}
        </div>
        <div className="flex gap-2">
          <SelectBox
            items={memberPageSizeOptions}
            value={pageSize?.toString() ?? ''}
            onChange={handlePageSizeChange}
            width="w-[140px]"
            size="sm"
          />
        </div>
      </div>
      <div className="flex h-[480px] min-h-0 flex-col overflow-hidden">
        <DataGrid
          data={data}
          columns={MEMBER_COLUMNS_STATIC}
          pageable
          sortable
          selectable
          dataItemKey="userCode"
          selectedKeys={selection.selectedIds}
          pageSize={pageSize}
          bordered
          isLoading={isLoading}
          className="flex h-full min-h-0 flex-1 flex-col"
          {...(isServerPaging && {
            totalCount,
            skip: (pageNum - 1) * (pageSize ?? 1),
            onPageChange: selection.handlePageChange,
          })}
          onSelectionChange={selection.handleSelectionChange}
          onHeaderSelectionChange={selection.handleHeaderSelectionChange}
        >
          <DataGridEmpty type="event" />
        </DataGrid>
      </div>
    </div>
  )
}

MemberList.displayName = 'MemberList'

export const MemberListMemo = React.memo(MemberList)
MemberListMemo.displayName = 'MemberListMemo'
