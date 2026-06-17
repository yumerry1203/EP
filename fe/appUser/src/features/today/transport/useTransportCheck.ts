import type { EventTransportParticipantItem } from '@repo/api/event-transport'
import { getEventTransportAssignmentList } from '@repo/api/event-transport'
import type { EventScheduleDateGroup } from '@repo/api/schedule'
import { isEventScheduleUnifiedDto } from '@repo/api/schedule'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useMemo, useState } from 'react'

import {
  TRANSPORT_SCHEDULE_LIST_QUERY_KEY_BASE,
  transportAssignmentListQueryKey,
} from '@/features/today/transport/queryKeys'

/**
 * TODAY > 교통 배차 정보 > 인원 체크 페이지 로직
 *
 * eventCode, eventScheduleNo, eventTransportNo 를 route params 로 받아
 * getEventTransportAssignmentList API 를 호출한다.
 * 일정·교통편 표시 정보는 TanStack Query 캐시에서 읽는다 (한글 텍스트 파라미터 전달 제거).
 */
export const useTransportCheck = () => {
  const params = useLocalSearchParams<{
    eventCode: string
    eventScheduleNo: string
    eventTransportNo: string
  }>()

  const eventCode = params.eventCode || undefined
  const eventScheduleNo = params.eventScheduleNo ? Number(params.eventScheduleNo) : undefined
  const eventTransportNo = params.eventTransportNo ? Number(params.eventTransportNo) : undefined

  const queryClient = useQueryClient()

  const { data, isLoading } = useQuery({
    queryKey: transportAssignmentListQueryKey(eventCode, eventScheduleNo, eventTransportNo),
    queryFn: () =>
      getEventTransportAssignmentList({
        eventCode: eventCode!,
        eventScheduleNo: eventScheduleNo!,
        eventTransportNo: eventTransportNo!,
      }),
    enabled: eventCode != null && eventScheduleNo != null && eventTransportNo != null,
    staleTime: 1000 * 60 * 2,
  })

  const participantList = useMemo(() => data?.participantList ?? [], [data?.participantList])
  const seatCapacityCount = data?.seatCapacityCount ?? 0

  const [showUnassignedOnly, setShowUnassignedOnly] = useState(false)

  const filteredParticipants = useMemo((): EventTransportParticipantItem[] => {
    if (showUnassignedOnly) {
      return participantList.filter((p) => p.assignedTransportNo == null)
    }
    return participantList
  }, [participantList, showUnassignedOnly])

  const assignedCount = useMemo(
    () => participantList.filter((p) => p.assignedTransportNo != null).length,
    [participantList]
  )

  // 캐시에서 일정·교통편 정보를 읽어 scheduleInfo 구성
  // 캐시 구조: 날짜(ymd)별 EventScheduleDateGroup (getToday per-date 결과) — eventCode 범위 전체 스캔
  const scheduleInfo = useMemo(() => {
    const empty = {
      scheduleName: '',
      departurePlaceName: '',
      arrivalPlaceName: '',
      transportIdentifier: '',
    }
    if (eventScheduleNo == null || eventTransportNo == null) return empty

    const cachedList = queryClient.getQueriesData<EventScheduleDateGroup | null>({
      queryKey: [...TRANSPORT_SCHEDULE_LIST_QUERY_KEY_BASE, eventCode],
    })

    for (const [, group] of cachedList) {
      if (!group) continue
      // scheduleList 항목별 assignedTransport(단건)에서 교통수단·일정 정보 함께 조회
      // (서버 정본 2026-06: assignedTransportList 제거 → 일정 항목별 단건)
      for (const row of group.scheduleList ?? []) {
        if (!isEventScheduleUnifiedDto(row)) continue
        if (row.scheduleClassification !== 'NORMAL') continue
        if (row.scheduleNo !== eventScheduleNo) continue

        const transport = row.assignedTransport
        if (!transport || transport.eventTransportNo !== eventTransportNo) continue

        return {
          scheduleName: row.scheduleName,
          departurePlaceName: row.departurePlaceName ?? '',
          arrivalPlaceName: row.arrivalPlaceName ?? '',
          transportIdentifier: transport.transportIdentifier,
        }
      }
    }
    return empty
  }, [queryClient, eventCode, eventScheduleNo, eventTransportNo])

  return {
    isLoading,
    participantList: filteredParticipants,
    assignedCount,
    totalCount: participantList.length,
    seatCapacityCount,
    showUnassignedOnly,
    setShowUnassignedOnly,
    scheduleInfo,
  }
}
