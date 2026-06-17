import { type EventRoomListDtoV1, getEventRoomList } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'

import { EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS } from '@/entities/event/room/eventRoomQueryOptions'

export const EVENT_ROOM_CARD_LIST_QUERY_KEY = ['event', 'room', 'card-list'] as const

/**
 * 숙박일 기준 객실 카드 목록 조회.
 */
export const useGetEventRoomCardList = (eventRoomStayNo: number | null) => {
  return useQuery({
    queryKey: [...EVENT_ROOM_CARD_LIST_QUERY_KEY, eventRoomStayNo],
    queryFn: async (): Promise<EventRoomListDtoV1[]> => {
      if (eventRoomStayNo == null) return []
      const response = await getEventRoomList({ eventRoomStayNo })
      return response.list
    },
    enabled: eventRoomStayNo != null,
    staleTime: EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS,
    refetchOnMount: true, // 전역 'always' 무시하고 stale 일 때만 — 모달 재마운트 루프 억제 의도 보존
  })
}
