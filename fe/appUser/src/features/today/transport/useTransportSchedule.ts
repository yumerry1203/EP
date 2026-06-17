import type {
  EventScheduleDateGroup,
  EventScheduleListRow,
  EventScheduleUnifiedDtoV1,
  ScheduleListItem,
  TodayAssignedTransport,
} from '@repo/api/schedule'
import { isEventScheduleUnifiedDto } from '@repo/api/schedule'
import { getToday } from '@repo/api/today'
import { useQuery } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'

import { useIsOperator } from '@/entities/user/useIsOperator'
import { transportScheduleListQueryKey } from '@/features/today/transport/queryKeys'
import { parseYYYYMMDD, parseYYYYMMDDHHMM } from '@/shared/lib/format'
import { formatDate } from '@/shared/lib/utils'

// ─── 타입 ──────────────────────────────────────────────────────────────────────

/**
 * scheduleList 한 행에서 필요한 필드를 통합 추출 (레거시 + unified NORMAL 양쪽 대응)
 */
export interface TransportScheduleItem {
  eventScheduleNo: number
  scheduleName: string
  scheduleType?: string | null
  startDatetime: string
  endDatetime: string
  departurePlaceName?: string | null
  arrivalPlaceName?: string | null
  cancelYn: 'Y' | 'N'
}

/**
 * 일정 1건 + 그에 배정된 교통수단 목록
 */
export interface TransportScheduleGroup {
  scheduleItem: TransportScheduleItem
  transports: TodayAssignedTransport[]
}

// ─── 내부 헬퍼 ────────────────────────────────────────────────────────────────

/**
 * scheduleList 한 행 → TransportScheduleItem 정규화 (레거시 + unified NORMAL 양쪽)
 */
const normalizeScheduleRow = (row: EventScheduleListRow): TransportScheduleItem | null => {
  if (isEventScheduleUnifiedDto(row)) {
    // NORMAL·OPTION(옵션 소속 이동) 모두 동일 일정 필드 보유 → 그대로 매핑
    return {
      eventScheduleNo: row.scheduleNo,
      scheduleName: row.scheduleName,
      scheduleType: row.scheduleType,
      startDatetime: row.startDatetime,
      endDatetime: row.endDatetime,
      departurePlaceName: row.departurePlaceName,
      arrivalPlaceName: row.arrivalPlaceName,
      cancelYn: row.cancelYn === 'Y' ? 'Y' : 'N',
    }
  }
  // 레거시 ScheduleListItem
  const item = row as ScheduleListItem
  return {
    eventScheduleNo: item.eventScheduleNo,
    scheduleName: item.scheduleName,
    scheduleType: item.scheduleType,
    startDatetime: item.startDatetime,
    endDatetime: item.endDatetime,
    departurePlaceName: item.departurePlaceName,
    arrivalPlaceName: item.arrivalPlaceName,
    cancelYn: item.cancelYn === 'Y' ? 'Y' : 'N',
  }
}

/**
 * 날짜 그룹 하나에서 교통수단이 있는 일정 그룹 목록 생성.
 *
 * 서버 정본(2026-06): assignedTransportList 제거 → scheduleList 각 항목에
 * `assignedTransport`(단건)가 포함됨. NORMAL·OPTION(옵션 소속 이동) 가리지 않고
 * assignedTransport 가 있는 일정을 모두 수집. startDatetime 순 정렬.
 */
const buildTransportGroupsFromDateGroup = (
  group: EventScheduleDateGroup
): TransportScheduleGroup[] => {
  const groups: TransportScheduleGroup[] = []

  for (const row of group.scheduleList ?? []) {
    if (!isEventScheduleUnifiedDto(row)) continue
    const transport = (row as EventScheduleUnifiedDtoV1).assignedTransport
    if (!transport) continue

    const item = normalizeScheduleRow(row)
    if (!item) continue

    groups.push({ scheduleItem: item, transports: [transport] })
  }

  // startDatetime 순 정렬
  groups.sort((a, b) => {
    const aTime = parseYYYYMMDDHHMM(a.scheduleItem.startDatetime)?.getTime() ?? 0
    const bTime = parseYYYYMMDDHHMM(b.scheduleItem.startDatetime)?.getTime() ?? 0
    return aTime - bTime
  })

  return groups
}

// ─── 훅 ──────────────────────────────────────────────────────────────────────

/**
 * TODAY > 교통 배차 정보 페이지 로직
 *
 * - getToday(self) fanout으로 startDate~endDate 각 날짜 데이터 조회
 * - 선택 날짜 그룹에서 assignedTransportList를 eventScheduleNo로 그룹핑
 * - showCancelled: 취소일정 포함 토글
 * - showPast / hasPastItems: 지난 일정 숨기기 (endDatetime < now)
 */
export const useTransportSchedule = () => {
  const params = useLocalSearchParams<{
    eventCode: string
    startDate: string
    endDate: string
    /** 진입 시 선택할 날짜(YYYYMMDD) — 교통 버튼을 누른 일정의 날짜. 없으면 오늘 */
    date?: string
  }>()

  const eventCode = params.eventCode || undefined
  const { isOperator } = useIsOperator()

  // ─── 날짜 범위 계산 ────────────────────────────────────────────────────────
  const anchorDate = useMemo(() => {
    const parsed = parseYYYYMMDD(params.startDate)
    if (parsed) return parsed
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    return now
  }, [params.startDate])

  const afterDays = useMemo(() => {
    const start = parseYYYYMMDD(params.startDate)
    const end = parseYYYYMMDD(params.endDate)
    if (start && end) {
      const diff = Math.ceil((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24))
      return Math.max(diff, 0)
    }
    return 14
  }, [params.startDate, params.endDate])

  const [selectedDate, setSelectedDate] = useState(() => {
    // 교통 버튼을 누른 일정의 날짜(date param)로 진입 — 없으면 오늘
    const fromParam = parseYYYYMMDD(params.date)
    if (fromParam) return fromParam
    const now = new Date()
    now.setHours(0, 0, 0, 0)
    return now
  })

  const selectedYmd = useMemo(() => formatDate(selectedDate, 'yyyyMMdd'), [selectedDate])

  // ─── getToday: 선택 날짜 단위 조회 (날짜 탭마다 호출, react-query 가 날짜별 캐시) ───
  // 교통 전용: transportOnlyYn='Y' → 서버가 MV(이동) 일정만 반환
  const { data: selectedGroup, isLoading } = useQuery({
    queryKey: transportScheduleListQueryKey(eventCode, selectedYmd),
    queryFn: async (): Promise<EventScheduleDateGroup | null> => {
      const response = await getToday({
        timestamp: `${selectedYmd}1200`,
        eventCode,
        includeCancelledYn: 'Y',
        transportOnlyYn: 'Y',
      })
      return response.eventDetail?.scheduleDateGroup ?? null
    },
    enabled: eventCode != null && selectedYmd.length === 8,
    staleTime: 1000 * 60 * 2,
  })

  // ─── 토글 상태 ────────────────────────────────────────────────────────────
  const [showCancelled, setShowCancelled] = useState(false)
  const [showPast, setShowPast] = useState(false)

  // ─── 선택 날짜 그룹 → 교통수단 그룹 목록 ──────────────────────────────────
  const now = useMemo(() => new Date(), [])

  const allGroupsForDate = useMemo((): TransportScheduleGroup[] => {
    if (!selectedGroup) return []
    return buildTransportGroupsFromDateGroup(selectedGroup)
  }, [selectedGroup])

  const hasPastItems = useMemo(
    () =>
      allGroupsForDate.some((g) => {
        const end = parseYYYYMMDDHHMM(g.scheduleItem.endDatetime)
        return end != null && end <= now
      }),
    [allGroupsForDate, now]
  )

  const pastCount = useMemo(
    () =>
      allGroupsForDate.filter((g) => {
        const end = parseYYYYMMDDHHMM(g.scheduleItem.endDatetime)
        return end != null && end <= now
      }).length,
    [allGroupsForDate, now]
  )

  const transportGroups = useMemo((): TransportScheduleGroup[] => {
    return allGroupsForDate.filter((g) => {
      if (!showCancelled && g.scheduleItem.cancelYn === 'Y') return false
      if (!showPast) {
        const end = parseYYYYMMDDHHMM(g.scheduleItem.endDatetime)
        if (end != null && end <= now) return false
      }
      return true
    })
  }, [allGroupsForDate, showCancelled, showPast, now])

  const toggleShowPast = () => setShowPast((prev) => !prev)

  return {
    eventCode,
    isLoading,
    isOperator,
    anchorDate,
    afterDays,
    selectedDate,
    setSelectedDate,
    showCancelled,
    setShowCancelled,
    showPast,
    toggleShowPast,
    hasPastItems,
    pastCount,
    transportGroups,
    allGroupsForDate,
  }
}
