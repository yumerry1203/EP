import type { EventListItem, EventSearchRequest } from '@repo/api/event'
import { useNavigate, useRouterState } from '@tanstack/react-router'
import { useCallback, useEffect, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import type { EventStatusFilterKey } from '@/entities/event/eventStatusFilter'
import {
  buildSelectEventPopupSearchRequest,
  selectEventPopupListBase,
} from '@/entities/event/selectEventPopupSearch'
import { useEventSelectionStore } from '@/entities/event/store'
import { SelectEventPopup } from '@/entities/event/ui/SelectEventPopup'
import { useGetEventList } from '@/entities/event/useGetEventList'
import { useGridPageProps } from '@/shared/hooks/use-grid-page-props'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'

const ALL_STATUS_KEYS: EventStatusFilterKey[] = ['P', 'IP', 'C', 'X']

/**
 * 행사 선택 컴포넌트 (행사 드롭다운 버튼 + 팝업)
 * features/event 도메인 공유 UI — schedule/member/room/transport 등 하위 모듈에서 참조
 *
 * 행사 선택 시 URL search param 을 갱신 (store 직접 변경 X).
 * hydration 훅(`useEventSelectionFromSearch`)이 search → store 단방향 동기화를 담당.
 */
export const SelectEvent = () => {
  const clientNo = useAuthStore((s) => s.currentClient?.clientNo)
  const [open, setOpen] = useState(false)
  const [popupListParams, setPopupListParams] = useState<EventSearchRequest>(() =>
    selectEventPopupListBase()
  )

  useEffect(() => {
    if (!open) return
    setPopupListParams(selectEventPopupListBase())
  }, [open])

  const { data: eventListData } = useGetEventList(clientNo, popupListParams, Boolean(clientNo != null && open))
  const eventList = eventListData?.list ?? []
  const eventTotalCount = eventListData?.totalCount ?? 0
  const { gridSkip, onGridPageChange } = useGridPageProps(popupListParams, setPopupListParams)

  // selectedEventTitle 은 표시 목적만 — hydration 훅이 search → store 로 동기화
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const selectedEventTitle = useEventSelectionStore((s) => s.selectedEventTitle)
  const isEventSelected = selectedEventCode != null

  const navigate = useNavigate()
  const currentPath = useRouterState({ select: (s) => s.location.pathname })

  const [checkedStatus, setCheckedStatus] = useState<EventStatusFilterKey[]>([])

  const onStatusChange = useCallback((key: EventStatusFilterKey, checked: boolean) => {
    setCheckedStatus((prev) => {
      let next: EventStatusFilterKey[] = []
      if (key === 'all') {
        next = checked ? ['all', ...ALL_STATUS_KEYS] : []
      } else {
        next = checked
          ? [...prev.filter((v) => v !== 'all'), key]
          : prev.filter((v) => v !== key && v !== 'all')

        const allSelected = ALL_STATUS_KEYS.every((s) =>
          next.includes(s)
        )
        if (allSelected) next = ['all', ...ALL_STATUS_KEYS]
      }
      return next
    })
  }, [])

  const onReset = useCallback(() => {
    setCheckedStatus([])
    setPopupListParams(selectEventPopupListBase())
  }, [])

  const onSearchRequest = useCallback((keyword: string, keywordSelect: string, status: EventStatusFilterKey[], startDate?: Date, endDate?: Date) => {
    setPopupListParams(buildSelectEventPopupSearchRequest(keyword, keywordSelect, status, undefined, startDate, endDate))
  }, [])

  const onSelectEvent = useCallback(
    (event: EventListItem) => {
      void navigate({
        to: currentPath,
        search: (prev) => ({
          ...prev,
          eventCode: event.eventCode,
          eventNo: event.eventNo ?? undefined,
          startDate: event.startDate ?? undefined,
          endDate: event.endDate ?? undefined,
        }),
        replace: false,
      })
    },
    [navigate, currentPath]
  )

  return (
    <>
      <Button
        variant="ghost"
        className={cn(
          'h-[58px] rounded-none border-b-2 border-gray-3 p-0 pb-3 text-title-2 hover:bg-transparent',
          !isEventSelected && 'text-gray-1',
        )}
        onClick={() => {
          setOpen(true)
        }}
      >
        {selectedEventTitle}
        <img src="/images/common/icon_arrow_down.svg" alt="화살표" className="w-8 h-8 shrink-0 ml-6" />
      </Button>

      <SelectEventPopup
        open={open}
        onOpenChange={setOpen}
        checkedStatus={checkedStatus}
        onStatusChange={onStatusChange}
        onReset={onReset}
        onSearchRequest={onSearchRequest}
        eventList={eventList}
        eventTotalCount={eventTotalCount}
        gridSkip={gridSkip}
        onGridPageChange={onGridPageChange}
        onSelectEvent={onSelectEvent}
      />
    </>
  )
}
SelectEvent.displayName = 'SelectEvent'
