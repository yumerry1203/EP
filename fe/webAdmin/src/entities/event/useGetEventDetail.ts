import { type EventDetailItem, getEvent } from '@repo/api/event'
import { useQuery } from '@tanstack/react-query'

export const EVENT_DETAIL_QUERY_KEY = ['event', 'detail'] as const

export const eventDetailQueryKey = (eventCode: string | null | undefined) =>
  [...EVENT_DETAIL_QUERY_KEY, eventCode] as const

export const fetchEventDetailForCache = async (
  eventCode: string
): Promise<EventDetailItem> => getEvent({ eventCode })

/**
 * 행사 단건 상세 조회 (POST /event/getEvent)
 *
 * `eventCode` 가 null/undefined/'' 이면 fetch 하지 않는다 (enabled gate).
 *
 * 행사 인원/객실/일정/교통 페이지에서 선택된 행사의 메타(uniformCollectYn 등) 조회용.
 */
export const useGetEventDetail = (
  eventCode: string | null | undefined
) => {
  return useQuery<EventDetailItem>({
    queryKey: eventDetailQueryKey(eventCode),
    queryFn: () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return fetchEventDetailForCache(eventCode)
    },
    enabled: !!eventCode,
  })
}
