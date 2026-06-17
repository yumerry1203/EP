import { getEventRoomDashboard } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'
export const EVENT_ROOM_DASHBOARD_QUERY_KEY = ['event', 'room', 'dashboard'] as const

/**
 * 행사 전체 객실·참가자 배정 집계 (인원 배정 현황 배너).
 * POST .../event/room/getEventRoomDashboard
 */
export const useGetEventRoomDashboard = (
  eventCode: string | null,
  stayDate: string | null,
  options?: { enabled?: boolean },
) => {
  const enabled =
    (options?.enabled ?? true) && eventCode != null && stayDate != null && stayDate.length > 0

  return useQuery({
    queryKey: [...EVENT_ROOM_DASHBOARD_QUERY_KEY, eventCode, stayDate],
    queryFn: () => {
      if (eventCode == null || stayDate == null || stayDate.length === 0) {
        return Promise.reject(new Error('행사 또는 숙박일이 선택되지 않았습니다.'))
      }
      return getEventRoomDashboard({ eventCode, stayDate })
    },
    enabled,
  })
}
