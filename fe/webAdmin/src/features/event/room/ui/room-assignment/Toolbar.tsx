import type { RoomAssignmentScheduleProps } from '@/features/event/room/types'
import { Button } from '@/shared/ui/button'

import { RoomAssignmentDateSection } from './DateSection'
type RoomAssignmentToolbarProps = RoomAssignmentScheduleProps & {
  onAutoAssign: () => void
  onConfirmAssign: () => void
  onReRegister: () => void
  isAutoAssignPending: boolean
  isConfirmAssignPending?: boolean
  isReRegisterPending?: boolean
  isAutoAssignDisabled?: boolean
  isConfirmAssignDisabled?: boolean
  isReRegisterDisabled?: boolean
}

/**  상단 툴바 — 객실 재등록 / 자동 배정 / 배정 확정 */
export const RoomAssignmentToolbar = ({
  scheduleDate,
  onScheduleDateChange,
  scheduleDateMin,
  scheduleDateMax,
  onAutoAssign,
  onConfirmAssign,
  onReRegister,
  isAutoAssignPending,
  isConfirmAssignPending,
  isReRegisterPending,
  isAutoAssignDisabled,
  isConfirmAssignDisabled,
  isReRegisterDisabled,
}: RoomAssignmentToolbarProps) => {
  return (
    <div className="flex shrink-0 flex-wrap items-end justify-between gap-4">
      <RoomAssignmentDateSection
        scheduleDate={scheduleDate}
        onScheduleDateChange={onScheduleDateChange}
        scheduleDateMin={scheduleDateMin}
        scheduleDateMax={scheduleDateMax}
      />
      <div className="flex shrink-0 gap-2">
        <Button
          variant="common"
          size="lg"
          type="button"
          onClick={onReRegister}
          disabled={isReRegisterDisabled || isReRegisterPending}
        >
          객실 재등록
        </Button>
        <Button
          variant="secondary"
          size="lg"
          type="button"
          onClick={onAutoAssign}
          disabled={isAutoAssignDisabled || isAutoAssignPending}
        >
          {isAutoAssignPending ? '배정 중…' : '자동 배정'}
        </Button>
        <Button
          variant="common"
          size="lg"
          type="button"
          onClick={onConfirmAssign}
          disabled={isConfirmAssignDisabled || isConfirmAssignPending}
        >
          배정 확정
        </Button>
      </div>
    </div>
  )
}

RoomAssignmentToolbar.displayName = 'RoomAssignmentToolbar'
