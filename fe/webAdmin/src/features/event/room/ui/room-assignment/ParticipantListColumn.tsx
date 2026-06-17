import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'
import { useCodeList } from '@repo/common-code'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback, useEffect, useMemo } from 'react'

import { useOrgnzTree } from '@/entities/company/orgnz/useOrgnzTree'
import { EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX } from '@/entities/event/room/fetchAllEventRoomList'
import { FilterButton } from '@/features/event/FilterButton'
import type { MemberListFilterValues } from '@/features/event/participantFilter'
import type { RoomAssignmentParticipantListColumnProps } from '@/features/event/room/types'
import { useEventScopedClientNo } from '@/features/event/useEventScopedClientNo'
import { SelectBox } from '@/shared/components/combobox'
import { DataGrid, type DataGridSelectionChangeEvent } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
import { PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Pagination } from '@/shared/ui/pagination'

import { RoomAssignmentStatusBanner } from './StatusBanner'

const SEARCH_FIELD_OPTIONS = [
  { value: 'participantName', label: '참가자명(별명)' },
  { value: 'roomNumber', label: '객실번호' },
  { value: 'roomName', label: '객실명' },
]

const PARTICIPANT_GRID_COLUMNS = [
  { field: 'userCode', title: '구성원 코드', width: 98, ellipsis: true },
  {
    field: 'nickname',
    title: '참가자명(별명)',
    width: 115,
    sortable: true,
    ellipsis: true,
    cell: ({ dataItem }: { dataItem: EventRoomAssignmentListDtoV1 }) => {
      const nickname = dataItem.nickname ?? ''
      return <span title={nickname || undefined}>{nickname}</span>
    },
  },
  { field: 'roomName', title: '객실명', width: 100, sortable: true },
  { field: 'roomInfo', title: '객실 정보', width: 120, sortable: true },
  { field: 'eventRole', title: '행사 권한', width: 100, readFormat: 'EVENT_ROLE' },
  { field: 'gender', title: '성별', width: 60, readFormat: 'GENDER' },
  { field: 'departmentName', title: '조직', width: 80, sortable: true, ellipsis: true },
  {
    field: 'assignmentStatus',
    title: '배정 상태',
    width: 80,
    readFormat: 'ROOM_ASSIGNMENT_STATUS',
  },
]

export const RoomAssignmentParticipantListColumn = ({
  eventCode,
  eventRoomStayNo,
  participantPage,
  isParticipantListLoading = false,
  participantStatusCounts,
  selectedRoomSummary,
  onClearRoomSelection,
  appliedFilter,
  onFilterApply,
  pageNum,
  pageSize,
  skip,
  onPageChange,
  onPageSizeChange,
  onGoToPage,
  searchField,
  onSearchFieldChange,
  keyword,
  onKeywordChange,
  manualAssignSelection,
  manualAssignGridResetKey,
  onManualAssignSelectionChange,
  onOpenManualAssignModal,
  onRequestCancelAssignment,
  isCancelAssignmentPending,
}: RoomAssignmentParticipantListColumnProps) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const { map: roomAssignmentStatus } = useCodeList('ROOM_ASSIGNMENT_STATUS')
  // 조직 트리 — 선택된 행사 회사로 스코핑 (OWNER만 cross-client)
  const orgnzScopeClientNo = useEventScopedClientNo()
  const { treeData: orgnzTreeData } = useOrgnzTree(orgnzScopeClientNo)

  // 페이지 변경 시 수동 배정 선택 초기화 (서버 페이지네이션 — 다른 페이지 인원과 섞이지 않게)
  useEffect(() => {
    onManualAssignSelectionChange([])
  }, [pageNum, onManualAssignSelectionChange])

  const pageData = participantPage?.list ?? []
  const totalCount = participantPage?.totalCount ?? 0

  const manualAssignSelectedKeys = useMemo(
    () => new Set(manualAssignSelection.map((r) => String(r.userClientNo))),
    [manualAssignSelection]
  )

  const handleManualAssignSelectionChange = useCallback(
    (e: DataGridSelectionChangeEvent<EventRoomAssignmentListDtoV1>) => {
      onManualAssignSelectionChange(e.selectedRows)
    },
    [onManualAssignSelectionChange]
  )

  const handleFilterApply = useCallback(
    (filter: MemberListFilterValues) => {
      onFilterApply(filter)
      onManualAssignSelectionChange([])
    },
    [onFilterApply, onManualAssignSelectionChange]
  )

  const handleOpenManualAssign = useCallback(async () => {
    if (manualAssignSelection.length === 0) {
      await alert.info(MSG.room.manualAssignSelectEmpty)
      return
    }
    await queryClient.invalidateQueries({
      queryKey: [...EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX, eventRoomStayNo],
    })
    onOpenManualAssignModal()
  }, [alert, eventRoomStayNo, manualAssignSelection.length, onOpenManualAssignModal, queryClient])

  return (
    <div className="flex h-full min-h-0 min-w-0 flex-1 flex-col gap-10 overflow-hidden">
      <RoomAssignmentStatusBanner
        title="인원 배정 현황"
        icon="/images/common/icon_search_user.svg"
        segments={[
          { label: '전체', value: participantStatusCounts?.totalParticipant ?? 0 },
          {
            label: roomAssignmentStatus['N'] ?? '',
            value: participantStatusCounts?.unassigned ?? 0,
          },
          {
            label: roomAssignmentStatus['T'] ?? '',
            value: participantStatusCounts?.tempAssigned ?? 0,
          },
          {
            label: roomAssignmentStatus['C'] ?? '',
            value: participantStatusCounts?.confirmed ?? 0,
          },
        ]}
        segmentDensity="participant"
      />

      <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-hidden">
        {selectedRoomSummary ? (
          <Button
            onClick={onClearRoomSelection}
            className="flex h-7 w-full min-w-0 items-center justify-start px-0"
            aria-label="행사 인원 리스트로 돌아가기"
            variant="ghost"
          >
            <img src="/images/common/icon_back.svg" alt="뒤로가기" className="mr-2 h-6 w-6" />
            <div className="mr-4 max-w-[527px] truncate text-title-6">
              {selectedRoomSummary.hotel}
            </div>
            <span className="truncate text-body-5 text-gray-2">
              {selectedRoomSummary.roomType} ({selectedRoomSummary.roomNum}호)
            </span>
          </Button>
        ) : (
          <div className="shrink-0 text-title-6">행사 인원 리스트</div>
        )}

        <div className="flex shrink-0 items-center justify-between gap-4">
          <FilterButton
            value={appliedFilter}
            onApply={handleFilterApply}
            orgnzTreeData={orgnzTreeData}
          />
          <div className="flex min-w-0 flex-1 justify-end gap-2 sm:flex-none">
            <SelectBox
              items={SEARCH_FIELD_OPTIONS}
              value={searchField}
              onChange={(v) => onSearchFieldChange(v as typeof searchField)}
              placeholder="참가자명(별명)"
              width="w-[140px]"
              size="sm"
              ariaLabel="행사 인원 리스트"
            />
            <Input
              value={keyword}
              onChange={(e) => onKeywordChange(e.target.value)}
              placeholder="검색어를 입력해 주세요."
              size="sm"
              endIcon={<img src="/images/icons/icon_search_black.svg" alt="search" />}
              wrapperClassName="w-[240px]"
              className="w-[240px]"
            />
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-input">
          <div className="flex shrink-0 items-center justify-between border-b bg-muted px-6 py-4">
            <div className="flex items-center gap-3">
              {manualAssignSelection.length > 0 && (
                <Button
                  variant="common"
                  type="button"
                  size="sm"
                  className="border-input hover:border-input"
                  disabled={eventRoomStayNo == null || isCancelAssignmentPending}
                  onClick={() => void onRequestCancelAssignment(manualAssignSelection)}
                >
                  배정 취소
                </Button>
              )}
              <p className="flex items-baseline gap-2 text-body-5">
                <span className="font-medium text-gray-3">조회 결과</span>
                <span className="font-semibold text-primary-100">{totalCount}</span>
                <span className="font-medium text-gray-3">건</span>
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <Button
                variant="common"
                type="button"
                className="h-10 border-gray-3 px-4 text-body-5 font-semibold"
                disabled={eventCode == null || eventRoomStayNo == null}
                onClick={() => void handleOpenManualAssign()}
              >
                객실 수동 배정
              </Button>
              <SelectBox
                items={PAGE_SIZE_OPTIONS}
                value={String(pageSize)}
                onChange={onPageSizeChange}
                width="w-[134px]"
                size="sm"
                ariaLabel="페이지 단위"
              />
            </div>
          </div>

          <DataGrid<EventRoomAssignmentListDtoV1>
            key={`${pageNum}-${manualAssignGridResetKey}`}
            data={pageData}
            columns={PARTICIPANT_GRID_COLUMNS}
            dataItemKey="userClientNo"
            sortable
            bordered
            borderless
            pageable={false}
            totalCount={totalCount}
            skip={skip}
            pageSize={pageSize}
            onPageChange={onPageChange}
            isLoading={isParticipantListLoading}
            selectable={{ enabled: true, mode: 'multiple' }}
            selectedKeys={manualAssignSelectedKeys}
            onSelectionChange={handleManualAssignSelectionChange}
            className="h-[581px] overflow-y-auto"
          >
            <DataGridEmpty type="room" />
          </DataGrid>
        </div>
        <Pagination
          currentPage={pageNum}
          totalPages={Math.max(1, Math.ceil(totalCount / pageSize))}
          totalCount={totalCount}
          pageSize={pageSize}
          onPageChange={onGoToPage}
        />
      </div>
    </div>
  )
}

RoomAssignmentParticipantListColumn.displayName = 'RoomAssignmentParticipantListColumn'
