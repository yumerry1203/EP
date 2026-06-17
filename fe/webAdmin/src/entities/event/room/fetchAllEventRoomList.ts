import { type EventRoomListDtoV1, getEventRoomList } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'

const PAGE_SIZE = 500

/** 수동 배정 모달 전체 객실 목록 */
export const EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX = ['event', 'room', 'manual-assign-all'] as const

/** 숙박일 기준 객실 전체 조회(페이지 순회) — 수동 배정 모달 등 */
export const fetchAllEventRoomsForStay = async (
  eventRoomStayNo: number,
): Promise<EventRoomListDtoV1[]> => {
  const items: EventRoomListDtoV1[] = []
  let pageNum = 1
  for (;;) {
    const res = await getEventRoomList({ eventRoomStayNo, pageNum, pageSize: PAGE_SIZE })
    items.push(...res.list)
    if (res.list.length === 0 || res.list.length < PAGE_SIZE) break
    pageNum += 1
  }
  return items
}

/** 숙박일 기준 객실 전체 목록 조회 훅 — 수동 배정 모달용 */
export const useAllEventRoomsForStay = (
  eventRoomStayNo: number | null,
  enabled: boolean,
) =>
  useQuery({
    queryKey: [...EVENT_ROOM_MANUAL_ASSIGN_FULL_LIST_QUERY_PREFIX, eventRoomStayNo],
    queryFn: () => {
      if (eventRoomStayNo == null) return Promise.reject(new Error('숙박일 정보가 없습니다.'))
      return fetchAllEventRoomsForStay(eventRoomStayNo)
    },
    enabled: enabled && eventRoomStayNo != null,
  })
