/**
 * 행사 일정(NORMAL/OPTION) 조회 훅 — features 공유 위해 entities 위치
 *
 * - useEventScheduleData: 원시 그룹 + eventNo (옵션·일정 매퍼 공유 소스)
 * - useEventSchedule: useEventScheduleData 의 select 변형 — ScheduleItem[] 평탄화
 */

import type { EventScheduleDateGroup } from '@repo/api/schedule'
import { getToday } from '@repo/api/today'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useMemo } from 'react'

import { eventsScheduleDataQueryKey } from '@/entities/event/queryKeys'
import { flattenSchedulesWithOptionSummariesFromGroups } from '@/entities/event/scheduleMapper'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'

export interface EventScheduleData {
  groups: EventScheduleDateGroup[]
  eventNo?: number
}

const buildYmdRange = (startYmd: string | undefined, endYmd: string | undefined): string[] => {
  if (startYmd == null || endYmd == null) return []
  if (startYmd.length !== 8 || endYmd.length !== 8) return []

  const start = new Date(
    Number(startYmd.slice(0, 4)),
    Number(startYmd.slice(4, 6)) - 1,
    Number(startYmd.slice(6, 8)),
  )
  const end = new Date(
    Number(endYmd.slice(0, 4)),
    Number(endYmd.slice(4, 6)) - 1,
    Number(endYmd.slice(6, 8)),
  )
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || start > end) return []

  const out: string[] = []
  for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
    const yyyy = String(d.getFullYear())
    const mm = String(d.getMonth() + 1).padStart(2, '0')
    const dd = String(d.getDate()).padStart(2, '0')
    out.push(`${yyyy}${mm}${dd}`)
  }
  return out
}

const KO_DAYS = ['일', '월', '화', '수', '목', '금', '토'] as const

const createEmptyScheduleGroup = (ymd: string): EventScheduleDateGroup => {
  const date = new Date(
    Number(ymd.slice(0, 4)),
    Number(ymd.slice(4, 6)) - 1,
    Number(ymd.slice(6, 8)),
  )
  return {
    eventDate: ymd,
    monthDay: `${ymd.slice(4, 6)}/${ymd.slice(6, 8)}`,
    dayOfWeek: KO_DAYS[date.getDay()] ?? '',
    scheduleList: [],
  }
}

/**
 * 행사 일정 원시 그룹 조회 — POST /today/getToday
 *
 * @param eventCode 행사 코드
 * @param eventNo 행사 PK — 일정 카드/교통 API용 메타. 날짜 범위는 useGetEventDetail 캐시의 startDate/endDate 를 사용한다.
 */
export const useEventScheduleData = (eventCode: string, eventNo?: number) => {
  const queryClient = useQueryClient()
  const eventDetailQuery = useGetEventDetail(eventCode)
  const event = eventDetailQuery.data
  const eventYmds = useMemo(
    () => buildYmdRange(event?.startDate, event?.endDate),
    [event?.startDate, event?.endDate],
  )
  const effectiveEventNo = eventNo ?? event?.eventNo

  const q = useQuery({
    queryKey: eventsScheduleDataQueryKey(eventCode),
    queryFn: async (): Promise<EventScheduleData> => {
      const groupByDate = new Map<string, EventScheduleDateGroup>(
        eventYmds.map((ymd) => [ymd, createEmptyScheduleGroup(ymd)]),
      )

      const responses = await Promise.all(
        eventYmds.map((ymd) =>
          getToday({
            timestamp: `${ymd}1200`,
            eventCode,
            includeCancelledYn: 'Y',
          }),
        ),
      )

      for (const response of responses) {
        const group = response.eventDetail?.scheduleDateGroup
        if (group?.eventDate) {
          groupByDate.set(group.eventDate, group)
        }
      }

      return { groups: eventYmds.map((ymd) => groupByDate.get(ymd)!), eventNo: effectiveEventNo }
    },
    enabled: !!eventCode && eventYmds.length > 0,
    staleTime: 1000 * 60 * 5,
  })

  // eventNo 가 나중에 확정되면 기존 캐시에 eventNo 만 패치
  useEffect(() => {
    if (effectiveEventNo == null) return
    const cached = queryClient.getQueryData<EventScheduleData>(
      eventsScheduleDataQueryKey(eventCode),
    )
    if (cached && cached.eventNo !== effectiveEventNo) {
      queryClient.setQueryData<EventScheduleData>(eventsScheduleDataQueryKey(eventCode), {
        ...cached,
        eventNo: effectiveEventNo,
      })
    }
  }, [effectiveEventNo, eventCode, queryClient])

  const shouldFetchSchedule = !!eventCode && eventYmds.length > 0

  return {
    ...q,
    isLoading: (!!eventCode && eventDetailQuery.isLoading) || q.isLoading,
    isPending:
      (!!eventCode && eventDetailQuery.isPending) ||
      (shouldFetchSchedule && q.isPending),
  }
}

/**
 * 행사 일정 조회 — POST /today/getToday
 *
 * 통합 응답에서 일반(NORMAL·레거시) 일정과 옵션일정 요약을 펼쳐 `ScheduleItem[]` 로 반환한다.
 *
 * @param eventCode 행사 코드
 * @param _scheduleId 미사용 (시그니처 호환)
 * @param eventNo 행사 PK — useGetEventDetail 에서 주입하면 getEventDetail 중복 호출 방지
 */
export const useEventSchedule = (eventCode: string, _scheduleId?: string, eventNo?: number) => {
  const q = useEventScheduleData(eventCode, eventNo)
  const data = useMemo(
    () =>
      q.data
        ? flattenSchedulesWithOptionSummariesFromGroups(q.data.groups, q.data.eventNo)
        : undefined,
    [q.data],
  )
  return {
    ...q,
    data,
  }
}
