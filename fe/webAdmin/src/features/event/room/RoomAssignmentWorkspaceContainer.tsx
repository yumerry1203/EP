import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'
import { useCallback, useRef, useState } from 'react'

import { useAutoRoomAssignmentCompleteDialog } from '@/features/event/room/auto-assign/useAutoRoomAssignmentCompleteDialog'
import { useAutoRoomAssignmentConfirmDialog } from '@/features/event/room/auto-assign/useAutoRoomAssignmentConfirmDialog'
import { useEventRoomAutoAssignment } from '@/features/event/room/auto-assign/useEventRoomAutoAssignment'
import { useCancelRoomAssignmentConfirmDialog } from '@/features/event/room/cancel-assign/useCancelRoomAssignmentConfirmDialog'
import { useEventRoomCancelAssignment } from '@/features/event/room/cancel-assign/useEventRoomCancelAssignment'
import { useConfirmRoomAssignmentCompleteDialog } from '@/features/event/room/confirm-assign/useConfirmRoomAssignmentCompleteDialog'
import { useConfirmRoomAssignmentConfirmDialog } from '@/features/event/room/confirm-assign/useConfirmRoomAssignmentConfirmDialog'
import { useEventRoomConfirmAssignment } from '@/features/event/room/confirm-assign/useEventRoomConfirmAssignment'
import { ManualRoomAssignmentModal } from '@/features/event/room/manual-assign/ui/popup/ManualRoomAssignmentModal'
import { useEventRoomReRegister } from '@/features/event/room/re-register/useEventRoomReRegister'
import type {
  RoomAssignmentParticipantStatusCounts,
  RoomAssignmentRoomStatusCounts,
  RoomCardItem,
} from '@/features/event/room/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { RoomAssignmentWorkspace } from './ui/room-assignment/Workspace'

export type RoomAssignmentWorkspaceContainerProps = {
  scheduleDate: Date
  onScheduleDateChange: (date: Date) => void
  scheduleDateMin?: Date
  scheduleDateMax?: Date
  eventCode: string | null
  eventRoomStayNo: number | null
  stayDate: string
  roomCards: RoomCardItem[]
  participantStatusCounts: RoomAssignmentParticipantStatusCounts | undefined
  roomStatusCounts: RoomAssignmentRoomStatusCounts
  onOpenRoomInfoRegisterModal: () => void
}

/**
 * 객실 배정 `/event/room/list` — 자동·확정·**배정 취소**·재등록·수동 배정 등 **형제 sub-feature 훅 조합**(도메인 루트 assembly).
 * `RoomAssignmentWorkspace` 는 툴바·본문 레이아웃만 렌더한다 (ARCHITECTURE §sub-feature 형제 직접 import 금지 → ui 레이어 분리).
 */
export const RoomAssignmentWorkspaceContainer = ({
  scheduleDate,
  onScheduleDateChange,
  scheduleDateMin,
  scheduleDateMax,
  eventCode,
  eventRoomStayNo,
  stayDate,
  roomCards,
  participantStatusCounts,
  roomStatusCounts,
  onOpenRoomInfoRegisterModal,
}: RoomAssignmentWorkspaceContainerProps) => {
  const { runAutoAssignment, isPending: isAutoAssignPending } = useEventRoomAutoAssignment(
    eventCode,
    eventRoomStayNo,
    stayDate
  )
  const { confirmAssignment, isPending: isConfirmAssignPending } = useEventRoomConfirmAssignment(
    eventCode,
    eventRoomStayNo,
    stayDate
  )
  const { alert } = useAlert()
  const { cancelAssignment, isPending: isCancelAssignmentPending } = useEventRoomCancelAssignment(
    eventCode,
    eventRoomStayNo,
    stayDate
  )

  const [manualAssignOpen, setManualAssignOpen] = useState(false)
  const [autoAssignConfirmOpen, setAutoAssignConfirmOpen] = useState(false)
  const [autoAssignCompleteOpen, setAutoAssignCompleteOpen] = useState(false)
  const [confirmAssignConfirmOpen, setConfirmAssignConfirmOpen] = useState(false)
  const [confirmAssignCompleteOpen, setConfirmAssignCompleteOpen] = useState(false)
  const [manualAssignGridResetKey, setManualAssignGridResetKey] = useState(0)
  const [manualAssignSelection, setManualAssignSelection] = useState<
    EventRoomAssignmentListDtoV1[]
  >([])
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false)
  const pendingCancelParticipantIdsRef = useRef<number[]>([])

  const { handleReRegister, isPending: isReRegisterPending } = useEventRoomReRegister(
    eventCode,
    eventRoomStayNo,
    stayDate,
    onOpenRoomInfoRegisterModal
  )

  const openManualAssignModal = useCallback(() => {
    setManualAssignOpen(true)
  }, [])

  const handleRequestCancelAssignment = useCallback(
    async (rows: EventRoomAssignmentListDtoV1[]) => {
      const assigned = rows.filter((row) => row.assignmentStatus !== 'N')
      if (assigned.length === 0) {
        await alert.info(MSG.room.cancelAssignEmpty)
        return
      }
      pendingCancelParticipantIdsRef.current = assigned.map((r) => r.userClientNo)
      setCancelConfirmOpen(true)
    },
    [alert]
  )

  const handleCancelAssignmentConfirm = useCallback(async () => {
    const userClientNoList = pendingCancelParticipantIdsRef.current
    if (userClientNoList.length === 0) return

    await cancelAssignment({ userClientNoList })
    pendingCancelParticipantIdsRef.current = []
    setManualAssignSelection([])
  }, [cancelAssignment])

  useCancelRoomAssignmentConfirmDialog({
    open: cancelConfirmOpen,
    onOpenChange: setCancelConfirmOpen,
    onConfirm: handleCancelAssignmentConfirm,
  })

  const disabledRoomActions = eventCode == null || eventRoomStayNo == null
  const isConfirmAssignDisabled = (participantStatusCounts?.tempAssigned ?? 0) < 1

  useAutoRoomAssignmentConfirmDialog({
    open: autoAssignConfirmOpen,
    onOpenChange: setAutoAssignConfirmOpen,
    onConfirm: async () => {
      await runAutoAssignment()
      setAutoAssignCompleteOpen(true)
    },
  })

  useAutoRoomAssignmentCompleteDialog({
    open: autoAssignCompleteOpen,
    onOpenChange: setAutoAssignCompleteOpen,
  })

  useConfirmRoomAssignmentConfirmDialog({
    open: confirmAssignConfirmOpen,
    onOpenChange: setConfirmAssignConfirmOpen,
    onConfirm: async () => {
      await confirmAssignment()
      setConfirmAssignCompleteOpen(true)
    },
  })

  useConfirmRoomAssignmentCompleteDialog({
    open: confirmAssignCompleteOpen,
    onOpenChange: setConfirmAssignCompleteOpen,
  })

  return (
    <>
      <RoomAssignmentWorkspace
        scheduleDate={scheduleDate}
        onScheduleDateChange={onScheduleDateChange}
        scheduleDateMin={scheduleDateMin}
        scheduleDateMax={scheduleDateMax}
        eventCode={eventCode}
        eventRoomStayNo={eventRoomStayNo}
        stayDate={stayDate}
        roomCards={roomCards}
        participantStatusCounts={participantStatusCounts}
        roomStatusCounts={roomStatusCounts}
        toolbar={{
          onAutoAssign: () => setAutoAssignConfirmOpen(true),
          onConfirmAssign: () => setConfirmAssignConfirmOpen(true),
          onReRegister: handleReRegister,
          isAutoAssignPending,
          isConfirmAssignPending,
          isReRegisterPending,
          isAutoAssignDisabled: disabledRoomActions,
          isConfirmAssignDisabled,
          isReRegisterDisabled: disabledRoomActions || roomCards.length === 0,
        }}
        manualAssignGrid={{
          selection: manualAssignSelection,
          gridResetKey: manualAssignGridResetKey,
          onSelectionChange: setManualAssignSelection,
          onOpenModal: openManualAssignModal,
          onRequestCancelAssignment: handleRequestCancelAssignment,
          isCancelAssignmentPending,
        }}
      />
      <ManualRoomAssignmentModal
        open={manualAssignOpen}
        onOpenChange={setManualAssignOpen}
        selectedParticipants={manualAssignSelection}
        eventCode={eventCode}
        eventRoomStayNo={eventRoomStayNo}
        stayDate={stayDate}
        onAssignSuccess={() => {
          setManualAssignSelection([])
          setManualAssignGridResetKey((k) => k + 1)
        }}
      />
    </>
  )
}

RoomAssignmentWorkspaceContainer.displayName = 'RoomAssignmentWorkspaceContainer'
