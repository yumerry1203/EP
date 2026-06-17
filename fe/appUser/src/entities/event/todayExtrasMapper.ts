import type { TodayAssignedRoom } from '@repo/api/schedule'
import type { TodayUniformInfo } from '@repo/api/today'

import type { Option, OptionChoiceItem, RoomInfo } from '@/entities/event/types'

const EMPTY_ROOM: RoomInfo = {
  propertyName: undefined,
  type: '미배정',
  num: '-',
  mate: [],
  stayScheduleLabel: undefined,
}

/**
 * getToday `eventDetail.uniformInfo` → ScheduleActionButton 용 Option[] (0 또는 1행).
 *
 * 서버 정본 2026-06: `uniformInputDeadlineDate`(YYYYMMDD 필수) 추가 — date/deadlineYmd 에 채움.
 * ScheduleActionButton 은 date.length>0 일 때만 마감 박스를 그린다.
 * 마감일 기준 게이팅(confirmDisabled 연결)은 후속 단계.
 */
export const mapTodayUniformInfo = (uniformInfo: TodayUniformInfo | null | undefined): Option[] => {
  const opts = uniformInfo?.optionList ?? []
  if (opts.length === 0) return []

  const choices: OptionChoiceItem[] = opts
    .filter((o) => o.uniformOptionNo != null)
    .map((o) => ({ value: String(o.uniformOptionNo), label: o.optionName }))

  const selectedNo = uniformInfo?.selectedUniformOptionNo
  const selectedLabel =
    selectedNo != null ? (choices.find((c) => c.value === String(selectedNo))?.label ?? '') : ''

  const deadlineYmd = uniformInfo?.uniformInputDeadlineDate ?? ''

  return [
    {
      title: uniformInfo?.uniformCategoryName ?? '단체복',
      option: selectedLabel,
      date: deadlineYmd,
      deadlineYmd,
      choices,
    },
  ]
}

/**
 * getToday `assignedRoom` → ScheduleActionButton 용 RoomInfo + 배정 여부.
 *
 * 매핑: 숙소명=roomName(제목) · 유형=roomType(배지) · 객실번호=roomNumber.
 * 갭(getToday 미제공): 룸메이트(mate)·숙박일정(stayScheduleLabel) → 빈 값.
 */
export const mapTodayAssignedRoom = (
  assignedRoom: TodayAssignedRoom | null | undefined
): { roomInfo: RoomInfo; hasRoomAssignment: boolean } => {
  if (assignedRoom == null) {
    return { roomInfo: EMPTY_ROOM, hasRoomAssignment: false }
  }
  return {
    roomInfo: {
      propertyName: (assignedRoom.roomName ?? '').trim() || undefined,
      type: (assignedRoom.roomType ?? '').trim() || '객실',
      num: (assignedRoom.roomNumber ?? '').trim() || '-',
      mate: [],
      stayScheduleLabel: undefined,
    },
    hasRoomAssignment: true,
  }
}
