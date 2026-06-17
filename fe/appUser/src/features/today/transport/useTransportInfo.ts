import type { EventScheduleDateGroup } from '@repo/api/schedule'
import { isEventScheduleUnifiedDto } from '@repo/api/schedule'
import { useQueryClient } from '@tanstack/react-query'
import { useLocalSearchParams } from 'expo-router'
import { useMemo } from 'react'

import { toScheduleTagType } from '@/entities/event/scheduleMapper'
import { TRANSPORT_SCHEDULE_LIST_QUERY_KEY_BASE } from '@/features/today/transport/queryKeys'
import { formatYYYYMMDDHHMMTime } from '@/shared/lib/format'
import { firstRouteParam } from '@/shared/lib/router'
import type { ScheduleTagType } from '@/shared/ui/schedule-tag'

/**
 * TODAY > 교통 배차 정보 > 인원 정보 페이지 로직
 *
 * eventCode, eventScheduleNo, eventTransportNo, index(선택)를 route params로 받아
 * getToday 캐시(Map<string(ymd), EventScheduleDateGroup>)에서 transport·schedule 정보를 읽는다.
 * 추가 API 호출 없음.
 */
export const useTransportInfo = () => {
  const params = useLocalSearchParams<{
    eventCode: string
    eventScheduleNo: string
    eventTransportNo: string
    index: string
  }>()

  const eventCode = firstRouteParam(params.eventCode) || undefined
  const eventScheduleNo = params.eventScheduleNo ? Number(params.eventScheduleNo) : undefined
  const eventTransportNo = params.eventTransportNo ? Number(params.eventTransportNo) : undefined
  const index = params.index ? Number(params.index) : undefined

  const queryClient = useQueryClient()

  const info = useMemo(() => {
    const empty = {
      scheduleType: 'etc' as ScheduleTagType,
      scheduleName: '',
      startDatetime: '',
      endDatetime: '',
      departurePlaceName: '',
      arrivalPlaceName: '',
      // TODO: 운영자 getEventScheduleParticipantCheckinList 연동(#5) — getToday 에서 명단 제거됨
      passengers: [] as string[],
    }

    if (eventScheduleNo == null || eventTransportNo == null) return empty

    // 날짜별 캐시(getToday per-date)를 모두 스캔해 일치하는 일정·교통수단을 찾는다
    const cachedList = queryClient.getQueriesData<EventScheduleDateGroup | null>({
      queryKey: [...TRANSPORT_SCHEDULE_LIST_QUERY_KEY_BASE, eventCode],
    })

    for (const [, group] of cachedList) {
      if (!group) continue
      // scheduleList에서 assignedTransport(항목별 단건)로 교통수단·일정 정보를 함께 조회
      for (const row of group.scheduleList ?? []) {
        if (!isEventScheduleUnifiedDto(row)) continue
        if (row.scheduleClassification !== 'NORMAL') continue
        if (row.scheduleNo !== eventScheduleNo) continue

        const transport = row.assignedTransport
        if (!transport || transport.eventTransportNo !== eventTransportNo) continue

        return {
          scheduleType: toScheduleTagType(row.scheduleType ?? ''),
          scheduleName: row.scheduleName,
          startDatetime: row.startDatetime,
          endDatetime: row.endDatetime,
          departurePlaceName: row.departurePlaceName ?? '',
          arrivalPlaceName: row.arrivalPlaceName ?? '',
          // TODO: 운영자 getEventScheduleParticipantCheckinList 연동(#5) — getToday 에서 명단 제거됨
          passengers: [] as string[],
        }
      }
    }
    return empty
  }, [queryClient, eventCode, eventScheduleNo, eventTransportNo])

  const timeRange = useMemo(() => {
    const startTime = formatYYYYMMDDHHMMTime(info.startDatetime)
    const endTime = formatYYYYMMDDHHMMTime(info.endDatetime)
    return startTime && endTime ? `${startTime} ~ ${endTime}` : startTime || endTime || '-'
  }, [info.startDatetime, info.endDatetime])

  return {
    index,
    scheduleType: info.scheduleType,
    scheduleName: info.scheduleName,
    timeRange,
    departurePlaceName: info.departurePlaceName,
    arrivalPlaceName: info.arrivalPlaceName,
    passengers: info.passengers,
  }
}
