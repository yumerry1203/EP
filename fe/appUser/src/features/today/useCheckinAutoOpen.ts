import type { TodayCheckinSchedule } from '@repo/api/today'
import { useEffect } from 'react'

import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'

/**
 * 체크인 임박 일정 자동 오픈 (트리거 ②) — TODAY 진입/refetch 시 동작.
 *
 * 서버 `checkinScheduleList` 는 시작 10분 전·미체크인 일정을 **임박순(시간 정렬)** 으로 준다.
 * 모달이 닫혀 있을 때(`pendingScheduleCode === null`) 가장 임박한 **미닫힘** 일정 1건을 연다.
 * 닫거나 체크인한 일정은 `dismissedScheduleCodes` 로 제외돼 다시 열리지 않는다(시간순 다음 건으로 진행).
 * 푸시(`openCheckin`)로 이미 대상이 잡혀 있으면 그 일정을 우선한다(여기서는 동작 안 함).
 */
/** 임박순 목록에서 아직 닫지 않은(미dismiss) 가장 임박한 일정 코드. 없으면 null. */
export const pickNextCheckinScheduleCode = (
  checkinScheduleList: TodayCheckinSchedule[],
  dismissedScheduleCodes: string[]
): string | null =>
  checkinScheduleList.find((schedule) => !dismissedScheduleCodes.includes(schedule.scheduleCode))
    ?.scheduleCode ?? null

export const useCheckinAutoOpen = (checkinScheduleList: TodayCheckinSchedule[]) => {
  const pendingScheduleCode = useCheckinModalStore((s) => s.pendingScheduleCode)
  const dismissedScheduleCodes = useCheckinModalStore((s) => s.dismissedScheduleCodes)
  const openCheckin = useCheckinModalStore((s) => s.openCheckin)

  useEffect(() => {
    if (pendingScheduleCode) return
    const next = pickNextCheckinScheduleCode(checkinScheduleList, dismissedScheduleCodes)
    if (next) openCheckin(next)
  }, [checkinScheduleList, pendingScheduleCode, dismissedScheduleCodes, openCheckin])
}
