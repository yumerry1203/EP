import { type EventSearchRequest } from '@repo/api/event'
import { useCodeList } from '@repo/common-code'
import { Plus } from 'lucide-react'
import { useCallback, useMemo, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { usePermissions } from '@/entities/auth/usePermissions'
import { type EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import { EventListMemo as EventList } from '@/entities/event/ui/EventList'
import type { EventRow } from '@/entities/event/ui/EventListColumns'
import { useEventStatusCheckbox } from '@/entities/event/useEventStatusCheckbox'
import { useListPagination } from '@/shared/hooks/useListPagination'
import { getLocalCalendarYearRange } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'

import { EventSearchForm } from '../EventSearchForm'
import {
  buildEventSearchRequest,
  createEventListInitialSearchState,
  defaultEventListSearchRequest,
  EVENT_KEYWORD_OPTIONS,
  type EventSearchKeywordKey,
} from './eventListSearch'
import { EventCreateEditPopup } from './form/ui/EventCreateEditPopup'
import { useEventListActions } from './list/useEventListActions'
import { useEventListPageQuery } from './list/useEventListPageQuery'

/**
 * 전체 행사 조회 페이지 콘텐츠
 */
export const EventListContent = () => {
  const clientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const { hasAnyRole } = usePermissions()
  const { map: progressLabelMap } = useCodeList('EVENT_PROGRESS_STATUS')
  const { options: eventStatusOptions } = useEventStatusCheckbox('all')

  const eventListSearchSeed = useMemo(() => createEventListInitialSearchState(), [])
  const [searchParams, setSearchParams] = useState<EventSearchRequest>(eventListSearchSeed.request)
  const [searchSeq, setSearchSeq] = useState(0)
  const { pageNum, pageSize, handlePageChange, handlePageSizeChange, resetPage } = useListPagination()
  const queryParams = useMemo(
    () => ({ ...searchParams, pageNum, pageSize }),
    [searchParams, pageNum, pageSize],
  )
  const { data, isLoading, isFetching } = useEventListPageQuery(clientNo, queryParams, searchSeq)
  const rows = useMemo(() => data?.list ?? [], [data?.list])
  const showInitialLoading = isLoading && !data
  // 행사 등록 버튼: 총관리자(O)·대표관리자(R)·관리자(A)만 노출 (기획 5-5)
  const canCreateEvent = hasAnyRole(['O', 'R', 'A'])

  const [popupOpen, setPopupOpen] = useState(false)
  const [editingEvent, setEditingEvent] = useState<EventRow | null>(null)

  const handleOpenCreate = useCallback(() => {
    setEditingEvent(null)
    setPopupOpen(true)
  }, [])

  const handleOpenEdit = useCallback((row: EventRow) => {
    setEditingEvent(row)
    setPopupOpen(true)
  }, [])

  const handlePopupOpenChange = useCallback((open: boolean) => {
    setPopupOpen(open)
    if (!open) setEditingEvent(null)
  }, [])

  const {
    handleMoveToSchedule,
    handleMoveToMembers,
    handleDeleteEvent,
    handleCancelEvent,
    handleEditEvent: handleEditAction,
  } = useEventListActions({
    clientNo,
    onEdit: handleOpenEdit,
  })

  const handleSearchSubmit = useCallback(
    (payload: {
      keywordSelect: string
      keyword: string
      startDate?: Date
      endDate?: Date
      checkedStatus: EventStatusFilterKey[]
    }) => {
      setSearchParams(
        buildEventSearchRequest({
          keywordSelect: (payload.keywordSelect || 'EVENT_CODE') as EventSearchKeywordKey,
          keyword: payload.keyword,
          startDate: payload.startDate,
          endDate: payload.endDate,
          checkedStatus: payload.checkedStatus,
        }),
      )
      setSearchSeq((n) => n + 1)
      resetPage()
    },
    [resetPage],
  )

  const handleSearchReset = useCallback(() => {
    setSearchParams(defaultEventListSearchRequest())
    setSearchSeq((n) => n + 1)
    resetPage()
  }, [resetPage])

  return (
    <div>
      <div className="flex gap-8 items-center">
        <h1 className="text-title-1">전체 행사 조회</h1>
        {canCreateEvent && (
          <Button variant="secondary" onClick={handleOpenCreate}>
            <Plus className="h-4 w-4 mr-2" />
            행사 등록
          </Button>
        )}
      </div>
      <EventSearchForm<EventStatusFilterKey>
        keywordPlaceholder="검색어를 입력해 주세요."
        keywordOptions={EVENT_KEYWORD_OPTIONS}
        periodLabel="행사 기간"
        statusLabel="진행상태"
        statusOptions={eventStatusOptions}
        defaultPeriod={eventListSearchSeed.period}
        resetPeriod={() => getLocalCalendarYearRange()}
        restrictPeriodPickersToTodayOrFuture={false}
        onSearch={handleSearchSubmit}
        onReset={handleSearchReset}
      />
      {clientNo == null && (
        <p className="text-body-4 text-gray-3 mt-6">조직을 선택한 후 행사 목록을 조회할 수 있습니다.</p>
      )}

      {showInitialLoading ? (
        <div className="flex items-center justify-center mt-10">
          <LoadingSpinner />
        </div>
      ) : (
        <EventList
          data={rows}
          totalCount={data?.totalCount}
          isGridLoading={isFetching}
          progressLabelMap={progressLabelMap}
          onClickSchedule={handleMoveToSchedule}
          onClickMembers={handleMoveToMembers}
          onClickCancel={handleCancelEvent}
          onClickDelete={handleDeleteEvent}
          onClickEdit={handleEditAction}
          pageNum={pageNum}
          pageSize={pageSize}
          onPageChange={handlePageChange}
          onPageSizeChange={handlePageSizeChange}
        />
      )}
      <EventCreateEditPopup
        open={popupOpen}
        onOpenChange={handlePopupOpenChange}
        editingEvent={editingEvent}
      />
    </div>
  )
}

EventListContent.displayName = 'EventListContent'
