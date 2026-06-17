/**
 * 일정 표시 가공 훅 — 데이터 소스(API) 와 독립된 순수 가공 로직
 *
 * - 선택 날짜(`selectedDate`) 기준 그 날 일정 필터
 * - 현재 시각(`now`) 기준 past/upcoming/ongoing 분기
 * - 운영자 여부(`getUserContext`) 자체 조회
 *
 * 데이터 소스는 호출부가 결정:
 * - events 탭: `useEventSchedule(eventCode)` → 행사 기간별 `getToday`
 * - today 탭: `getToday` 응답을 평탄화한 결과
 *
 * 양쪽 탭이 동일한 가공 로직을 공유한다.
 */

import { useEffect, useMemo, useRef, useState } from 'react'

import { mapScheduleForDisplay } from '@/entities/event/displaySchedule'
import type { ScheduleItem } from '@/entities/event/types'
import { useIsOperator } from '@/entities/user/useIsOperator'
import type { DayItem } from '@/shared/lib/generateDays'
import { formatDate } from '@/shared/lib/utils'

const KO_DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

interface Options {
  /** 미주입 시 scheduleItems 의 eventDate 에서 자동 추출 */
  eventDates?: DayItem[]
  /** 기본 false — 예정 일정 1개만 표시, 나머지는 "더 보기" 토글 */
  defaultExpandUpcoming?: boolean
  /** 기본 false — 지난 일정 숨김, 토글로 표시 */
  defaultShowPast?: boolean
}

export const useScheduleDisplayLogic = (
  scheduleItems: ScheduleItem[],
  options?: Options,
) => {
  const { isOperator } = useIsOperator()

  const now = useMemo(() => new Date(), [])
  const anchorDate = useMemo(() => {
    const d = new Date(now)
    d.setHours(0, 0, 0, 0)
    return d
  }, [now])

  const [selectedDate, setSelectedDate] = useState(() => new Date(now))
  const initialDateApplied = useRef(false)

  // 일정 데이터 로드 후, 오늘 날짜에 해당하는 일정이 없으면 첫 번째 일정 날짜로 이동
  useEffect(() => {
    if (initialDateApplied.current || scheduleItems.length === 0) return
    initialDateApplied.current = true

    const todayYmd = formatDate(now, 'yyyyMMdd')
    const hasTodaySchedule = scheduleItems.some(
      (s) => !s.eventDate || s.eventDate === todayYmd,
    )
    if (hasTodaySchedule) return

    const firstDate = scheduleItems.find((s) => s.eventDate)?.eventDate
    if (!firstDate || firstDate.length < 8) return

    const y = Number(firstDate.slice(0, 4))
    const m = Number(firstDate.slice(4, 6)) - 1
    const d = Number(firstDate.slice(6, 8))
    setSelectedDate(new Date(y, m, d))
  }, [scheduleItems, now])

  const [showPast, setShowPast] = useState(options?.defaultShowPast ?? false)
  const [expandUpcoming, setExpandUpcoming] = useState(options?.defaultExpandUpcoming ?? false)
  const [showCancelled, setShowCancelled] = useState(false)

  const selectedYmd = useMemo(() => formatDate(selectedDate, 'yyyyMMdd'), [selectedDate])

  /**
   * scheduleItems 의 eventDate 를 순서 유지 + 중복 제거해 DayItem 배열로 변환 — DateSlider 에 전달
   *
   * eventDate 가 없는 항목은 "날짜 무관, 항상 표시" 용도(visibleSchedules 필터의 `!s.eventDate` 분기)이므로
   * DateSlider 날짜 버튼 생성 대상에서 의도적으로 제외한다.
   */
  const eventDatesOverride = options?.eventDates
  const eventDates = useMemo((): DayItem[] => {
    if (eventDatesOverride) return eventDatesOverride
    const seen = new Set<string>()
    const result: DayItem[] = []
    for (const s of scheduleItems) {
      if (!s.eventDate || s.eventDate.length !== 8 || seen.has(s.eventDate)) continue
      seen.add(s.eventDate)
      const y = Number(s.eventDate.slice(0, 4))
      const m = Number(s.eventDate.slice(4, 6)) - 1
      const d = Number(s.eventDate.slice(6, 8))
      const full = new Date(y, m, d)
      result.push({ date: String(d), day: KO_DAYS[full.getDay()] ?? '', full })
    }
    return result
  }, [scheduleItems, eventDatesOverride])

  const displaySchedule = useMemo(() => {
    const forDay = scheduleItems.filter((s) => !s.eventDate || s.eventDate === selectedYmd)
    return mapScheduleForDisplay(forDay)
  }, [scheduleItems, selectedYmd])

  const baseDate = formatDate(selectedDate, 'yyyy-MM-dd')

  const parsedSchedule = useMemo(() => {
    return displaySchedule
      .map((item) => {
        const ymd = item.eventDate
        const dateStr =
          ymd && ymd.length >= 8
            ? `${ymd.slice(0, 4)}-${ymd.slice(4, 6)}-${ymd.slice(6, 8)}`
            : baseDate
        const startDate = new Date(`${dateStr}T${item.startTime || '00:00'}:00`)
        // endTime 누락 시 startDate 를 endDate 로 간주 — 무한 "진행중" 회피
        const endDate = item.endTime
          ? new Date(`${dateStr}T${item.endTime}:00`)
          : startDate
        return {
          ...item,
          startDate,
          endDate,
        }
      })
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
  }, [displaySchedule, baseDate])

  // 일정 분류
  // - past:     endDate <= now
  // - ongoing:  startDate <= now < endDate
  // - upcoming: now < startDate
  const pastCount = useMemo(
    () => parsedSchedule.filter((item) => item.endDate <= now).length,
    [parsedSchedule, now],
  )
  const hasPastItems = pastCount > 0

  const visibleSchedules = useMemo(() => {
    let upcomingCount = 0
    return parsedSchedule.filter((item) => {
      const isPast = item.endDate <= now
      const isUpcoming = item.startDate > now
      if (!showPast && isPast) return false
      if (!showCancelled && item.isCancel) return false
      // 진행중은 항상 표시, 예정만 더보기 카운트로 집계
      if (isUpcoming) {
        upcomingCount++
        if (!expandUpcoming && upcomingCount > 1) return false
      }
      return true
    })
  }, [parsedSchedule, showPast, showCancelled, expandUpcoming, now])

  const hasMultipleUpcoming = useMemo(() => {
    return parsedSchedule.filter(
      (s) => s.startDate > now && (!s.isCancel || showCancelled),
    ).length > 1
  }, [parsedSchedule, showCancelled, now])

  const yearMonth = `${selectedDate.getFullYear()}년 ${selectedDate.getMonth() + 1}월`

  const toggleShowPast = () => setShowPast((prev) => !prev)
  const toggleExpandUpcoming = () => setExpandUpcoming((prev) => !prev)
  const toggleShowCancelled = (val: boolean) => setShowCancelled(val)

  return {
    isOperator,
    now,
    anchorDate,
    eventDates,
    selectedDate,
    selectedYmd,
    setSelectedDate,
    showPast,
    expandUpcoming,
    showCancelled,
    parsedSchedule,
    visibleSchedules,
    pastCount,
    hasPastItems,
    hasMultipleUpcoming,
    yearMonth,
    toggleShowPast,
    toggleExpandUpcoming,
    toggleShowCancelled,
  }
}
