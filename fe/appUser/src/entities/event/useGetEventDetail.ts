import { getEvent } from '@repo/api/event'
import { useQuery } from '@tanstack/react-query'

import { mapEventDetailToEvent } from '@/entities/event/eventMapper'
import { eventsDetailQueryKey } from '@/entities/event/queryKeys'

import type { Event } from './types'

/**
 * 행사 상세 쿼리 — POST /event/getEvent
 *
 * @todo isScheduleShared 등 목록 메타가 필요하면 서버에 detail 응답 확장 요청.
 *   현재 list 호출 제거 → isScheduleShared 미채움 → "행사 일정 보기" 카드 비표시.
 */
export const useGetEventDetail = (id: string | undefined) => {
  return useQuery<Event | null>({
    queryKey: eventsDetailQueryKey(id),
    queryFn: async (): Promise<Event | null> => {
      if (!id) return null
      const detail = await getEvent({ eventCode: id })
      return mapEventDetailToEvent(detail)
    },
    enabled: !!id,
    staleTime: 1000 * 60 * 5,
  })
}
