import { type EventRoomStayListDtoV1, getEventRoomStayList } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'

import { EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS } from '@/entities/event/room/eventRoomQueryOptions'
import { formatDate } from '@/shared/lib/format'

export const ROOM_REUSABLE_QUERY_KEY = ['room', 'reusable'] as const

/** 다른 일정에서 재사용 가능한 객실(일정) 목록 — 등록된 객실 정보 불러오기 팝업. */
export const useReusableRoomList = (
  eventCode: string | null,
  scheduleDate: Date | null,
  enabled: boolean,
) => {
  const ymd = scheduleDate ? formatDate.toYYYYMMDD(scheduleDate) : ''

  return useQuery({
    queryKey: [...ROOM_REUSABLE_QUERY_KEY, eventCode, ymd],
    queryFn: async (): Promise<EventRoomStayListDtoV1[]> => {
      if (eventCode == null || !ymd) return []
      const stayList = await getEventRoomStayList({ eventCode })
      return stayList.filter((stay) => stay.stayDate !== ymd && stay.roomCount > 0)
    },
    enabled: enabled && eventCode != null && !!ymd,
    staleTime: EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS,
    refetchOnMount: true, // 전역 'always' 무시하고 stale 일 때만 — 모달 재마운트 루프 억제 의도 보존
  })
}
