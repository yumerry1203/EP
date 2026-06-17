import type { EventRoomListGenderCode } from '@repo/api/event-room'
import { useEffect, useMemo, useState } from 'react'

import { formatRoomListGenderLabel } from '@/entities/event/room/formatRoomListGenderLabel'
import { useGetEventRoomCardList } from '@/entities/event/room/useGetEventRoomCardList'
import { useGetEventRoomDashboard } from '@/entities/event/room/useGetEventRoomDashboard'
import { useGetEventRoomList } from '@/entities/event/room/useGetEventRoomList'
import { useEventSelectionStore } from '@/entities/event/store'
import { RoomInfoRegisterModal } from '@/features/event/room/excel-register/ui/popup/RoomInfoRegisterModal'
import { RoomInfoLoadModal } from '@/features/event/room/info-load/ui/popup/RoomInfoLoadModal'
import type {
  RoomAssignmentParticipantStatusCounts,
  RoomAssignmentRoomStatusCounts,
  RoomCardItem,
} from '@/features/event/room/types'
import { SelectEvent } from '@/features/event/SelectEvent'
import { formatDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { LoadingSpinner } from '@/shared/ui/loading-spinner'

import { RoomAssignmentWorkspaceContainer } from './RoomAssignmentWorkspaceContainer'
import { resolveRoomScheduleDateRange } from './stayDateRange.utils'
import { RoomAssignmentNoRoomsGuide } from './ui/room-assignment/NoRoomsGuide'
import { RoomAssignmentSelectEventGuide } from './ui/room-assignment/SelectEventGuide'

/**
 * `/event/room/list`
 */
export const RoomAssignmentPage = () => {
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const selectedEventStartDate = useEventSelectionStore((s) => s.selectedEventStartDate)
  const selectedEventEndDate = useEventSelectionStore((s) => s.selectedEventEndDate)
  const { data: roomStayList, isPending: isStayListPending } = useGetEventRoomList(selectedEventCode)

  // 숙박일(stay)은 행사 마지막 날(체크아웃)을 포함하지 않으므로, 날짜 선택 범위를 행사기간이
  // 아니라 실제 stay 목록 기준으로 제한한다(상세·근거: stayDateRange.utils).
  const { min: scheduleDateMin, max: scheduleDateMax } = useMemo(
    () => resolveRoomScheduleDateRange(roomStayList, selectedEventStartDate, selectedEventEndDate),
    [roomStayList, selectedEventStartDate, selectedEventEndDate],
  )

  const [scheduleDate, setScheduleDate] = useState(() => new Date())
  const scheduleDateStr = formatDate.toYYYYMMDD(scheduleDate)
  const targetStay =
    roomStayList?.find((stay) => stay.stayDate === scheduleDateStr) ?? null
  const targetEventRoomStayNo = targetStay?.eventRoomStayNo ?? null

  const canLoadRoomInfo =
    (roomStayList?.some((stay) => stay.roomCount > 0) ?? false)

  const { data: roomCardList = [], isPending: isRoomCardPending } =
    useGetEventRoomCardList(targetEventRoomStayNo)

  const { data: roomDashboard } = useGetEventRoomDashboard(selectedEventCode, scheduleDateStr, {
    enabled: targetEventRoomStayNo != null,
  })

  const participantStatusCounts = useMemo((): RoomAssignmentParticipantStatusCounts | undefined => {
    if (!roomDashboard) return undefined
    return {
      totalParticipant: roomDashboard.totalParticipantCount,
      unassigned: roomDashboard.unassignedCount,
      tempAssigned: roomDashboard.tempAssignedCount,
      confirmed: roomDashboard.confirmedAssignedCount,
    }
  }, [roomDashboard])

  const roomCards = useMemo(
    (): RoomCardItem[] =>
      roomCardList.map((room) => ({
        id: room.eventRoomNo,
        hotel: room.roomName,
        roomNum: room.roomNumber,
        roomType: room.roomType,
        genderLabel: formatRoomListGenderLabel(room.gender as EventRoomListGenderCode),
        assigned: room.assignedCount,
        capacity: room.roomCapacityCount,
      })),
    [roomCardList],
  )
  const hasRooms = roomCards.length > 0

  const roomStatusCounts = useMemo((): RoomAssignmentRoomStatusCounts => {
    const totalRegistered = roomCards.length
    const assignmentCompleted = roomCards.filter((r) => r.assigned >= r.capacity).length
    const remainingRooms = roomCards.filter((r) => r.assigned < r.capacity).length
    return { totalRegistered, assignmentCompleted, remainingRooms }
  }, [roomCards])

  const [dateInitializedEventCode, setDateInitializedEventCode] = useState<string | null>(null)
  const [roomInfoImported, setRoomInfoImported] = useState(false)
  const [roomInfoRegisterOpen, setRoomInfoRegisterOpen] = useState(false)
  const [roomInfoLoadOpen, setRoomInfoLoadOpen] = useState(false)

  useEffect(() => {
    setRoomInfoImported(false)
    setDateInitializedEventCode(null)
  }, [selectedEventCode])

  // 보고 있는 숙박일(stay)이 바뀌면 직전 날짜에서 '불러오기'로 켠 워크스페이스 강제표시 래치를 해제한다.
  // 해제하지 않으면 객실 없는 날짜로 이동해도 빈 그리드 워크스페이스가 그대로 노출된다.
  useEffect(() => {
    setRoomInfoImported(false)
  }, [targetEventRoomStayNo])

  useEffect(() => {
    if (!selectedEventCode || dateInitializedEventCode === selectedEventCode) return

    const parsedStartDate = selectedEventStartDate
      ? formatDate.parseYYYYMMDD(selectedEventStartDate)
      : undefined
    if (parsedStartDate) {
      setScheduleDate(parsedStartDate)
    } else {
      const firstStayDate = roomStayList?.[0]?.stayDate
      const parsedStayDate = firstStayDate ? formatDate.parseYYYYMMDD(firstStayDate) : undefined
      setScheduleDate(parsedStayDate ?? new Date())
    }
    setDateInitializedEventCode(selectedEventCode)
  }, [dateInitializedEventCode, roomStayList, selectedEventCode, selectedEventStartDate])

  const showAssignmentWorkspace = hasRooms || roomInfoImported
  const isPending = isStayListPending || (targetEventRoomStayNo != null && isRoomCardPending)
  const isWorkspaceLayout =
    Boolean(selectedEventCode) && !isPending && showAssignmentWorkspace

  return (
    <div
      className={cn(
        'flex min-h-0 flex-col gap-[60px] overflow-hidden',
        !isWorkspaceLayout && 'h-[calc(100dvh-13.75rem)] max-h-[calc(100dvh-13.75rem)]',
      )}
    >
      <div className="flex shrink-0 items-center justify-between">
        <SelectEvent />
      </div>
      {selectedEventCode ? (
        <div className="flex min-h-0 flex-1 flex-col gap-6 overflow-hidden">
          {isPending ? (
            <div className="flex min-h-0 flex-1 items-center justify-center rounded-md border border-border bg-muted">
              <LoadingSpinner className="h-10 w-10" />
            </div>
          ) : showAssignmentWorkspace ? (
            <RoomAssignmentWorkspaceContainer
              scheduleDate={scheduleDate}
              onScheduleDateChange={setScheduleDate}
              scheduleDateMin={scheduleDateMin}
              scheduleDateMax={scheduleDateMax}
              eventCode={selectedEventCode}
              eventRoomStayNo={targetEventRoomStayNo}
              stayDate={scheduleDateStr}
              roomCards={roomCards}
              participantStatusCounts={participantStatusCounts}
              roomStatusCounts={roomStatusCounts}
              onOpenRoomInfoRegisterModal={() => setRoomInfoRegisterOpen(true)}
            />
          ) : (
            <RoomAssignmentNoRoomsGuide
              targetEventRoomStayNo={targetEventRoomStayNo}
              canLoadRoomInfo={canLoadRoomInfo}
              scheduleDate={scheduleDate}
              onScheduleDateChange={setScheduleDate}
              scheduleDateMin={scheduleDateMin}
              scheduleDateMax={scheduleDateMax}
              onOpenRoomRegister={() => setRoomInfoRegisterOpen(true)}
              onOpenLoadRoomInfo={() => setRoomInfoLoadOpen(true)}
            />
          )}
        </div>
      ) : (
        <RoomAssignmentSelectEventGuide />
      )}
      <RoomInfoRegisterModal
        open={roomInfoRegisterOpen}
        onOpenChange={setRoomInfoRegisterOpen}
        eventCode={selectedEventCode}
        targetEventRoomStayNo={targetEventRoomStayNo}
      />
      <RoomInfoLoadModal
        open={roomInfoLoadOpen}
        onOpenChange={setRoomInfoLoadOpen}
        eventCode={selectedEventCode}
        targetEventRoomStayNo={targetEventRoomStayNo}
        scheduleDate={scheduleDate}
        onLoadConfirm={() => setRoomInfoImported(true)}
      />
    </div>
  )
}

RoomAssignmentPage.displayName = 'RoomAssignmentPage'
