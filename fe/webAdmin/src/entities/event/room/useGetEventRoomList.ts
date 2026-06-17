import { type EventRoomStayListDtoV1, getEventRoomStayList } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'
export const EVENT_ROOM_LIST_QUERY_KEY = ['event', 'room', 'list'] as const

/**
 * 행사별 객실 목록 (객실 배정 화면).
 */
export const useGetEventRoomList = (eventCode: string | null) => {
  return useQuery({
    queryKey: [...EVENT_ROOM_LIST_QUERY_KEY, eventCode],
    queryFn: (): Promise<EventRoomStayListDtoV1[]> => {
      // enabled 가드로 실제로는 호출되지 않으나, 방어 패턴을 다른 entities 조회 훅(useGetEventDetail)과 통일
      if (eventCode == null) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return getEventRoomStayList({ eventCode })
    },
    enabled: eventCode != null,
  })
}
