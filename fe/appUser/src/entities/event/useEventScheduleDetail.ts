/**
 * 일정 상세(events 탭) 컴포지션 훅
 *
 * - `useEventSchedule(eventCode)` → 행사 기간별 `getToday` 호출
 * - `useScheduleDisplayLogic` 에 결과 위임 (selectedDate·필터·정렬·isOperator)
 *
 * today 홈은 `getToday` 응답을 `useScheduleDisplayLogic` 에 직접 주입한다 (TodaySchedule.tsx).
 */

import { useEventSchedule } from '@/entities/event/useEventSchedule'
import { useScheduleDisplayLogic } from '@/entities/event/useScheduleDisplayLogic'

interface Options {
  defaultExpandUpcoming?: boolean
  defaultShowPast?: boolean
}

export const useEventScheduleDetail = (
  eventCode: string,
  scheduleId: string,
  eventNo?: number,
  options?: Options,
) => {
  const { data: scheduleItems = [], isLoading } = useEventSchedule(
    eventCode,
    scheduleId,
    eventNo,
  )
  const display = useScheduleDisplayLogic(scheduleItems, options)

  return {
    isLoading,
    ...display,
  }
}
