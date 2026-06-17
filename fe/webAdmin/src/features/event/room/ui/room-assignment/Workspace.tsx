import type { EventRoomAssignmentListDtoV1 } from '@repo/api/event-room'

import type {
  RoomAssignmentParticipantStatusCounts,
  RoomAssignmentRoomStatusCounts,
  RoomAssignmentScheduleProps,
  RoomCardItem,
} from '@/features/event/room/types'

import { RoomAssignmentMainLayout } from './MainLayout'
import { RoomAssignmentToolbar } from './Toolbar'

/**
 * 객실 배정 메인 작업 영역 — 레이아웃만 담당 (훅·형제 sub-feature 조합은 `RoomAssignmentWorkspaceContainer`).
 */
export type RoomAssignmentWorkspacePresentationProps = RoomAssignmentScheduleProps & {
  eventCode: string | null
  eventRoomStayNo: number | null
  stayDate: string
  roomCards: RoomCardItem[]
  participantStatusCounts: RoomAssignmentParticipantStatusCounts | undefined
  roomStatusCounts: RoomAssignmentRoomStatusCounts
  toolbar: {
    onAutoAssign: () => void
    onConfirmAssign: () => void
    onReRegister: () => void
    isAutoAssignPending: boolean
    isConfirmAssignPending: boolean
    isReRegisterPending: boolean
    isAutoAssignDisabled: boolean
    isConfirmAssignDisabled: boolean
    isReRegisterDisabled: boolean
  }
  manualAssignGrid: {
    selection: EventRoomAssignmentListDtoV1[]
    gridResetKey: number
    onSelectionChange: (rows: EventRoomAssignmentListDtoV1[]) => void
    onOpenModal: () => void
    onRequestCancelAssignment: (rows: EventRoomAssignmentListDtoV1[]) => void
    isCancelAssignmentPending: boolean
  }
}

export const RoomAssignmentWorkspace = ({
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
  toolbar,
  manualAssignGrid,
}: RoomAssignmentWorkspacePresentationProps) => (
  <div className="flex min-h-0 flex-1 flex-col overflow-hidden gap-10">
    <RoomAssignmentToolbar
      scheduleDate={scheduleDate}
      onScheduleDateChange={onScheduleDateChange}
      scheduleDateMin={scheduleDateMin}
      scheduleDateMax={scheduleDateMax}
      onAutoAssign={toolbar.onAutoAssign}
      onConfirmAssign={toolbar.onConfirmAssign}
      onReRegister={toolbar.onReRegister}
      isAutoAssignPending={toolbar.isAutoAssignPending}
      isConfirmAssignPending={toolbar.isConfirmAssignPending}
      isReRegisterPending={toolbar.isReRegisterPending}
      isAutoAssignDisabled={toolbar.isAutoAssignDisabled}
      isConfirmAssignDisabled={toolbar.isConfirmAssignDisabled}
      isReRegisterDisabled={toolbar.isReRegisterDisabled}
    />
    <RoomAssignmentMainLayout
      eventCode={eventCode}
      eventRoomStayNo={eventRoomStayNo}
      stayDate={stayDate}
      roomCards={roomCards}
      participantStatusCounts={participantStatusCounts}
      roomStatusCounts={roomStatusCounts}
      manualAssignSelection={manualAssignGrid.selection}
      manualAssignGridResetKey={manualAssignGrid.gridResetKey}
      onManualAssignSelectionChange={manualAssignGrid.onSelectionChange}
      onOpenManualAssignModal={manualAssignGrid.onOpenModal}
      onRequestCancelAssignment={manualAssignGrid.onRequestCancelAssignment}
      isCancelAssignmentPending={manualAssignGrid.isCancelAssignmentPending}
    />
  </div>
)

RoomAssignmentWorkspace.displayName = 'RoomAssignmentWorkspace'
