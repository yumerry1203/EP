import type { RoomAssignmentScheduleProps } from '@/features/event/room/types'
import { Button } from '@/shared/ui/button'

import { RoomAssignmentDateSection } from './DateSection'

export type RoomAssignmentNoRoomsGuideProps = RoomAssignmentScheduleProps & {
  targetEventRoomStayNo: number | null
  canLoadRoomInfo: boolean
  /** 객실 등록 — `RoomAssignmentPage`에서 `RoomInfoRegisterModal` 단일 인스턴스로 처리 */
  onOpenRoomRegister: () => void
  /** 객실정보 불러오기 — Page에서 `RoomInfoLoadModal` 조립 */
  onOpenLoadRoomInfo: () => void
}

/**
 * 행사 선택 후 등록된 객실이 없을 때 (표현만 — excel-register·info-load 모달은 Page assembly).
 */
export const RoomAssignmentNoRoomsGuide = ({
  targetEventRoomStayNo,
  canLoadRoomInfo,
  scheduleDate,
  onScheduleDateChange,
  scheduleDateMin,
  scheduleDateMax,
  onOpenRoomRegister,
  onOpenLoadRoomInfo,
}: RoomAssignmentNoRoomsGuideProps) => {
  // 숙박일(stay)이 없는 행사(하루짜리 등)는 객실 등록 자체가 불가능하다 — 숙박은 "박" 단위라
  // 0박이면 stay가 0개이고, 서버는 stay를 자동 생성하지 않으며 FE엔 stay 생성 API가 없다.
  // 무반응(죽은) 등록 버튼 대신 사유를 명확히 안내한다.
  if (targetEventRoomStayNo == null) {
    return (
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 rounded-xl bg-muted"
        role="status"
        aria-live="polite"
      >
        <img src="/images/common/icon_empty_room.svg" alt="" />
        <p className="text-center text-body-2 text-gray-2">
          이 행사는 숙박일이 없어
          <br />
          객실을 등록할 수 없습니다.
        </p>
      </div>
    )
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col gap-10 overflow-hidden">
      <RoomAssignmentDateSection
        scheduleDate={scheduleDate}
        onScheduleDateChange={onScheduleDateChange}
        scheduleDateMin={scheduleDateMin}
        scheduleDateMax={scheduleDateMax}
      />
      <div
        className="flex min-h-0 flex-1 flex-col items-center justify-center gap-6 rounded-xl bg-muted"
        role="status"
        aria-live="polite"
      >
        <img src="/images/common/icon_empty_room.svg" alt="" />
        <p className="text-center text-body-2 text-gray-2">
          등록된 객실이 없습니다.
          <br />
          객실을 등록해 주세요.
        </p>
        <div className="flex justify-center gap-2">
          <Button variant="common" type="button" onClick={onOpenRoomRegister}>
            객실 등록
          </Button>
          {canLoadRoomInfo ? (
            <Button variant="secondary" type="button" onClick={onOpenLoadRoomInfo}>
              객실정보 불러오기
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  )
}

RoomAssignmentNoRoomsGuide.displayName = 'RoomAssignmentNoRoomsGuide'
