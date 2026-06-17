import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useGetEventRoomAssignmentList } from '@/entities/event/room/useGetEventRoomAssignmentList'
import {
  DEFAULT_MEMBER_LIST_FILTER,
  type MemberListFilterValues,
} from '@/features/event/participantFilter'
import {
  buildParticipantSearchList,
  mapFilterToHookParams,
} from '@/features/event/room/participantFilter.utils'
import type {
  RoomAssignmentParticipantStatusCounts,
  RoomAssignmentRoomStatusCounts,
  RoomAssignmentSelectedRoomSummary,
  RoomCardItem,
} from '@/features/event/room/types'
import type { ParticipantSearchField } from '@/features/event/room/types'
import { useEventRoomDeleteSelectedRooms } from '@/features/event/room/useEventRoomDeleteSelectedRooms'
import { useListPagination } from '@/shared/hooks/useListPagination'

import { RoomAssignmentParticipantListColumn } from './ParticipantListColumn'
import { RoomAssignmentRoomListColumn } from './RoomListColumn'

/** Room assignment main layout: room list + participant list */
export type RoomAssignmentMainLayoutProps = {
  eventCode: string | null
  /** 숙박일 PK — 수동 배정 API */
  eventRoomStayNo: number | null
  /** YYYYMMDD */
  stayDate: string
  roomCards: RoomCardItem[]
  participantStatusCounts: RoomAssignmentParticipantStatusCounts | undefined
  roomStatusCounts: RoomAssignmentRoomStatusCounts
  /** 수동 배정 모달과 공유 — 메인 그리드 선택 인원 */
  manualAssignSelection: EventRoomAssignmentListDtoV1[]
  /** 수동 배정 완료 후 참가자 그리드 선택 UI 리셋용 */
  manualAssignGridResetKey: number
  onManualAssignSelectionChange: (rows: EventRoomAssignmentListDtoV1[]) => void
  /** 그리드·툴바에서 모달을 열 때 */
  onOpenManualAssignModal: () => void
  /** 배정 취소 — 도메인 루트(`RoomAssignmentWorkspaceContainer`)에서 sub-feature 훅 조합 */
  onRequestCancelAssignment: (rows: EventRoomAssignmentListDtoV1[]) => void
  isCancelAssignmentPending: boolean
}

export const RoomAssignmentMainLayout = ({
  eventCode,
  eventRoomStayNo,
  stayDate,
  roomCards,
  participantStatusCounts,
  roomStatusCounts,
  manualAssignSelection,
  manualAssignGridResetKey,
  onManualAssignSelectionChange,
  onOpenManualAssignModal,
  onRequestCancelAssignment,
  isCancelAssignmentPending,
}: RoomAssignmentMainLayoutProps) => {
  const [selectedRoomId, setSelectedRoomId] = useState<number | null>(null)
  const [appliedFilter, setAppliedFilter] = useState<MemberListFilterValues>(DEFAULT_MEMBER_LIST_FILTER)
  const [searchField, setSearchField] = useState<ParticipantSearchField>('participantName')
  const [keyword, setKeyword] = useState('')

  const { pageNum, pageSize, skip, handlePageChange, handlePageSizeChange, resetPage, goToPage } =
    useListPagination()

  const { handleDeleteSelectedRooms, isPending: isDeletePending } =
    useEventRoomDeleteSelectedRooms(eventRoomStayNo)

  const handleSelectedRoomIdChange = useCallback((id: number | null) => {
    setSelectedRoomId(id)
    setAppliedFilter(DEFAULT_MEMBER_LIST_FILTER)
    setKeyword('')
    setSearchField('participantName')
    onManualAssignSelectionChange([])
  }, [onManualAssignSelectionChange])

  useEffect(() => {
    if (selectedRoomId == null) return
    if (!roomCards.some((r) => r.id === selectedRoomId)) {
      setSelectedRoomId(null)
    }
  }, [roomCards, selectedRoomId])

  // 필터·객실·키워드·필드·숙박일이 바뀌면 페이지 1로 리셋
  useEffect(() => {
    resetPage()
  }, [appliedFilter, selectedRoomId, stayDate, keyword, searchField, resetPage])

  const filterApiParams = useMemo(() => mapFilterToHookParams(appliedFilter), [appliedFilter])

  const searchList = useMemo(
    () => buildParticipantSearchList(searchField, keyword),
    [keyword, searchField],
  )

  const { data: participantPage, isFetching: isParticipantListLoading } =
    useGetEventRoomAssignmentList({
      eventCode,
      stayDate,
      eventRoomNo: selectedRoomId,
      ...filterApiParams,
      ...(searchList ? { searchList } : {}),
      pageNum,
      pageSize,
    })

  const selectedRoomSummary = useMemo((): RoomAssignmentSelectedRoomSummary | null => {
    if (selectedRoomId == null) return null
    const r = roomCards.find((x) => x.id === selectedRoomId)
    if (!r) return null
    return { hotel: r.hotel, roomType: r.roomType, roomNum: r.roomNum }
  }, [roomCards, selectedRoomId])

  const handleFilterApply = useCallback((filter: MemberListFilterValues) => {
    setAppliedFilter(filter)
  }, [])

  return (
    <div className="flex min-h-0 w-full min-w-0 flex-1 gap-8">
      <RoomAssignmentRoomListColumn
        roomCards={roomCards}
        roomStatusCounts={roomStatusCounts}
        selectedRoomId={selectedRoomId}
        onSelectedRoomIdChange={handleSelectedRoomIdChange}
        onDeleteSelectedRooms={async (checkedIds, currentRoomCards) => {
          const ok = await handleDeleteSelectedRooms(checkedIds, currentRoomCards)
          if (ok && selectedRoomId != null && checkedIds.has(selectedRoomId)) {
            handleSelectedRoomIdChange(null)
          }
          return ok
        }}
        isDeletePending={isDeletePending}
      />
      <RoomAssignmentParticipantListColumn
        eventCode={eventCode}
        eventRoomStayNo={eventRoomStayNo}
        participantPage={participantPage}
        isParticipantListLoading={isParticipantListLoading}
        participantStatusCounts={participantStatusCounts}
        selectedRoomSummary={selectedRoomSummary}
        onClearRoomSelection={() => handleSelectedRoomIdChange(null)}
        appliedFilter={appliedFilter}
        onFilterApply={handleFilterApply}
        pageNum={pageNum}
        pageSize={pageSize}
        skip={skip}
        onPageChange={handlePageChange}
        onPageSizeChange={handlePageSizeChange}
        onGoToPage={goToPage}
        searchField={searchField}
        onSearchFieldChange={setSearchField}
        keyword={keyword}
        onKeywordChange={setKeyword}
        manualAssignSelection={manualAssignSelection}
        manualAssignGridResetKey={manualAssignGridResetKey}
        onManualAssignSelectionChange={onManualAssignSelectionChange}
        onOpenManualAssignModal={onOpenManualAssignModal}
        onRequestCancelAssignment={onRequestCancelAssignment}
        isCancelAssignmentPending={isCancelAssignmentPending}
      />
    </div>
  )
}

RoomAssignmentMainLayout.displayName = 'RoomAssignmentMainLayout'
