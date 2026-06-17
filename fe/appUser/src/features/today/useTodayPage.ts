import { getToday, type TodayEventListItem, type TodayWeatherInfo } from '@repo/api/today'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { mapTodayUniformInfo } from '@/entities/event/todayExtrasMapper'
import type { Event, EventStaffContact } from '@/entities/event/types'
import { useRefetchOnRefocus } from '@/shared/hooks/useRefetchOnRefocus'
import { expandMonthDayRangeToYmd, formatDateRange } from '@/shared/lib/format'

import { TODAY_QUERY_KEY } from './queryKeys'
import type { TodayStatus, WeatherData } from './types'

/** YYYYMMDD (8자) → today.timestamp 와 비교용 키 */
const todayYmd = (date = new Date()): string => {
  const y = String(date.getFullYear())
  const m = String(date.getMonth() + 1).padStart(2, '0')
  const d = String(date.getDate()).padStart(2, '0')
  return `${y}${m}${d}`
}

/** 예정(미래) D-day 여부 — "D-N"만 true. 진행중/당일("D-DAY")·null 은 false (서버 정본 2026-06) */
const isUpcomingDday = (dday: string | null | undefined): boolean => !!dday && dday !== 'D-DAY'

/**
 * 서버 viewType + scheduleDateGroup + firstEventDday → FE TodayStatus 매핑.
 *
 * 서버 정본 (todayController.html, 5 case 분기):
 * - EMPTY                          → EMPTY
 * - SINGLE_EVENT_DETAIL + 첫 일정 <= 오늘 → ONGOING_SINGLE (case 1: 진행중 1건)
 * - SINGLE_EVENT_DETAIL + 첫 일정 >  오늘 → UPCOMING       (case 4: 예정 1건)
 * - MULTI_EVENT_LIST + 행사 firstEventDday "D-DAY"/null → ONGOING_MULTI (case 3: 진행중 ≥ 2)
 * - MULTI_EVENT_LIST + 행사 firstEventDday "D-N"        → UPCOMING       (case 5: 예정 ≥ 2)
 *
 * 2026-06: firstEventDday 가 응답 최상위 → 행사 단위(eventList[].firstEventDday)로 이동.
 * 가장 가까운 행사(eventList[0])의 D-day 로 case 3 vs 5 를 구분한다.
 */
const statusFromResponse = (
  viewType: string | undefined,
  firstEventDday: string | null | undefined,
  firstScheduleYmd: string | undefined,
  today: string
): TodayStatus => {
  if (viewType === 'EMPTY') return 'EMPTY'

  if (viewType === 'SINGLE_EVENT_DETAIL') {
    // case 1 vs case 4 — scheduleDateGroup.eventDate 와 today 비교
    if (firstScheduleYmd && firstScheduleYmd > today) return 'UPCOMING'
    return 'ONGOING_SINGLE'
  }

  if (viewType === 'MULTI_EVENT_LIST') {
    return isUpcomingDday(firstEventDday) ? 'UPCOMING' : 'ONGOING_MULTI'
  }

  return 'EMPTY'
}

const eventStatusFromTodayStatus = (status: TodayStatus): string =>
  status === 'UPCOMING' ? 'P' : 'IP'

const mapTodayEventToEvent = (
  item: TodayEventListItem,
  status: TodayStatus,
  today: string,
  yearHint?: string
): Event => {
  const { startYmd, endYmd } = expandMonthDayRangeToYmd(item.eventStartDate, item.eventEndDate, {
    baseYmd: today,
    yearHint,
    preference: yearHint ? 'none' : status === 'UPCOMING' ? 'future' : 'current',
  })
  return {
    id: item.eventCode,
    eventNo: item.eventNo,
    name: item.eventName,
    schedule: formatDateRange(startYmd, endYmd),
    startDate: startYmd,
    endDate: endYmd,
    location: item.eventPlaceName,
    status: eventStatusFromTodayStatus(status),
  }
}

const formatTemp = (value: number | null | undefined): string | null =>
  typeof value === 'number' ? `${Math.round(value)}°` : null

const mapWeatherInfo = (
  weatherInfo: TodayWeatherInfo | null | undefined
): WeatherData | undefined => {
  if (weatherInfo == null) return undefined

  const highTempLabel = formatTemp(weatherInfo.maxTempC)
  const lowTempLabel = formatTemp(weatherInfo.minTempC)
  const categoryCode = weatherInfo.weatherCategoryCode ?? null

  const hasAnyDisplayData =
    !!categoryCode ||
    highTempLabel != null ||
    lowTempLabel != null ||
    !!weatherInfo.weatherDate ||
    !!weatherInfo.weatherIconCode

  if (!hasAnyDisplayData) {
    return undefined
  }

  // regionName·countryName: 서버 weatherInfo 에 추가 예정 → 값 생기면 여기서 thread
  return {
    categoryCode,
    highTempLabel,
    lowTempLabel,
  }
}

/** today 응답 managerContactList → EventStaffContact (EventGuideInquiryModal 어댑터) */
const mapManagerContacts = (
  list: { contactName?: string; contactNumber?: string }[] | undefined
): EventStaffContact[] =>
  (list ?? [])
    .filter((m) => !!m.contactNumber)
    .map((m) => ({
      contactName: m.contactName ?? '',
      contactNumber: m.contactNumber ?? '',
    }))

/**
 * TODAY 탭 페이지 로직
 *
 * 서버 정본 `POST /today/getToday` 응답 한 번으로 viewType 분기·일정·날씨·운영자 연락처를 모두 받는다.
 * 별도 행사 상세/일정 API 호출 불필요.
 */
export const useTodayPage = () => {
  const { data, isLoading, refetch } = useQuery({
    queryKey: TODAY_QUERY_KEY,
    queryFn: () => getToday(),
  })

  /** Bottom Tab 재진입 시 getToday refetch (첫 포커스는 useQuery 초기 fetch 와 중복 방지로 스킵) */
  useRefetchOnRefocus([refetch])

  const today = useMemo(() => todayYmd(), [])

  const rawEvents = useMemo(() => data?.eventList ?? [], [data?.eventList])
  /** 가장 가까운 행사(eventList[0])의 D-day — case 3 vs 5 분기 키 (서버 정본 2026-06: 행사 단위) */
  const firstEventDday = rawEvents[0]?.firstEventDday ?? null
  /** eventCode → 각 행사 firstEventDday (UpcomingEventList 카드별 D-day 배지) */
  const ddayByEventCode = useMemo(
    () => Object.fromEntries(rawEvents.map((e) => [e.eventCode, e.firstEventDday ?? null])),
    [rawEvents]
  )
  // scheduleDateGroup 은 단일 객체(서버 정본 2026-06: 배열→단일).
  // TodaySchedule prop 은 배열을 기대하므로 단일 그룹을 배열로 감싸 전달.
  const scheduleDateGroupList = useMemo(
    () => (data?.eventDetail?.scheduleDateGroup ? [data.eventDetail.scheduleDateGroup] : []),
    [data?.eventDetail?.scheduleDateGroup]
  )
  const firstScheduleYmd = scheduleDateGroupList[0]?.eventDate
  /** 카드 일정(case 1/4)의 연도 힌트 — scheduleDateGroup.eventDate 의 YYYY */
  const yearHint = firstScheduleYmd?.slice(0, 4)

  const status = useMemo(
    () => statusFromResponse(data?.viewType, firstEventDday, firstScheduleYmd, today),
    [data?.viewType, firstEventDday, firstScheduleYmd, today]
  )

  const events = useMemo(
    () => rawEvents.map((item) => mapTodayEventToEvent(item, status, today, yearHint)),
    [rawEvents, status, today, yearHint]
  )

  const preparedEvents = useMemo(() => (status === 'UPCOMING' ? events : []), [events, status])
  const inProgressEvents = useMemo(
    () => (status === 'ONGOING_SINGLE' || status === 'ONGOING_MULTI' ? events : []),
    [events, status]
  )
  const [selectedDate, setSelectedDate] = useState(() => new Date())

  const currentEvent = inProgressEvents[0] ?? null
  const weather = useMemo(
    () => mapWeatherInfo(data?.eventDetail?.weatherInfo),
    [data?.eventDetail?.weatherInfo]
  )

  /** EventGuideInquiryModal 에 넘길 운영자 연락처 (어댑터 적용) */
  const managerContacts = useMemo(
    () => mapManagerContacts(data?.eventDetail?.managerContactList),
    [data?.eventDetail?.managerContactList]
  )

  /** ScheduleActionButton 단체복 행 (getToday eventDetail.uniformInfo) */
  const uniformRows = useMemo(
    () => mapTodayUniformInfo(data?.eventDetail?.uniformInfo),
    [data?.eventDetail?.uniformInfo]
  )

  /** 체크인 임박 일정 — 진행중 행사 전체 기준(viewType 무관, 시작 10분 전·미체크인). 서버 정렬: 임박순 */
  const checkinScheduleList = useMemo(
    () => data?.checkinScheduleList ?? [],
    [data?.checkinScheduleList]
  )

  const eventNotice = data?.eventDetail?.eventNotice ?? ''

  const anchorDate = useMemo(() => {
    const d = new Date()
    d.setHours(0, 0, 0, 0)
    return d
  }, [])

  return {
    status,
    isLoading,
    currentEvent,
    inProgressEvents,
    preparedEvents,
    weather,
    selectedDate,
    setSelectedDate,
    anchorDate,
    /** case 1·4 일정 그룹 (SINGLE 모드 한정, 그 외 빈 배열) */
    scheduleDateGroupList,
    /** 체크인 임박 일정 (진행중 행사 전체, viewType 무관 · 임박순) */
    checkinScheduleList,
    /** case 1·4 행사 안내문 */
    eventNotice,
    /** case 1·4 운영자 연락처 (EventStaffContact 어댑터 적용) */
    managerContacts,
    /** case 1·4 단체복 옵션 (ScheduleActionButton 용, getToday 도출) */
    uniformRows,
    /** 가장 가까운 행사(eventList[0])의 D-day — "D-N"(예정)·"D-DAY"(진행중)·null */
    firstEventDday,
    /** eventCode → 각 행사 firstEventDday (UpcomingEventList 카드별 D-day) */
    ddayByEventCode,
  }
}
