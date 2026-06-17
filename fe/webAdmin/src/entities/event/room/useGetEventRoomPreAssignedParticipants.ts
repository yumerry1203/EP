import { type EventRoomAssignmentListDtoV1, getEventRoomAssignmentList } from '@repo/api/event-room'
import { useQuery } from '@tanstack/react-query'

import { EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS } from '@/entities/event/room/eventRoomQueryOptions'
import {
  EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY,
  EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY,
} from '@/entities/event/room/useGetEventRoomAssignmentList'
const ASSIGNMENT_PAGE_SIZE = 200

const fetchRoomAssignedParticipants = async (
  eventCode: string,
  stayDate: string,
  eventRoomNo: number,
): Promise<EventRoomAssignmentListDtoV1[]> => {
  const rows: EventRoomAssignmentListDtoV1[] = []
  for (let pageNum = 1; pageNum <= 50; pageNum += 1) {
    const res = await getEventRoomAssignmentList({
      eventCode,
      stayDate,
      eventRoomNo,
      pageNum,
      pageSize: ASSIGNMENT_PAGE_SIZE,
    })
    rows.push(...res.list)
    if (res.list.length === 0 || rows.length >= res.totalCount) break
  }
  return rows
}

type UseGetEventRoomPreAssignedParticipantsParams = {
  eventCode: string | null
  stayDate: string | null
  eventRoomNo: number | null
  enabled?: boolean
}

export const useGetEventRoomPreAssignedParticipants = ({
  eventCode,
  stayDate,
  eventRoomNo,
  enabled = true,
}: UseGetEventRoomPreAssignedParticipantsParams) => {
  return useQuery({
    queryKey: [...EVENT_ROOM_PRE_ASSIGNED_QUERY_KEY, eventCode, stayDate, eventRoomNo],
    enabled: enabled && eventCode != null && Boolean(stayDate) && eventRoomNo != null,
    queryFn: async (): Promise<EventRoomAssignmentListDtoV1[]> => {
      if (eventCode == null || !stayDate || eventRoomNo == null) return []
      return fetchRoomAssignedParticipants(eventCode, stayDate, eventRoomNo)
    },
    staleTime: EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS,
    refetchOnMount: true, // 전역 'always' 무시하고 stale 일 때만 — 모달 재마운트 루프 억제 의도 보존
  })
}

type UseGetEventRoomSelectedRoomAssignedGendersParams = {
  eventCode: string | null
  stayDate: string | null
  eventRoomNo: number | null
  enabled?: boolean
}

export const useGetEventRoomSelectedRoomAssignedGenders = ({
  eventCode,
  stayDate,
  eventRoomNo,
  enabled = false,
}: UseGetEventRoomSelectedRoomAssignedGendersParams) => {
  return useQuery({
    queryKey: [...EVENT_ROOM_SELECTED_GENDERS_QUERY_KEY, eventCode, stayDate, eventRoomNo],
    enabled: enabled && eventCode != null && Boolean(stayDate) && eventRoomNo != null,
    queryFn: async (): Promise<Array<'M' | 'F'>> => {
      if (eventCode == null || !stayDate || eventRoomNo == null) return []
      const rows = await fetchRoomAssignedParticipants(eventCode, stayDate, eventRoomNo)
      return rows
        .map((item) => String(item.gender ?? '').toUpperCase())
        .filter((g): g is 'M' | 'F' => g === 'M' || g === 'F')
    },
    staleTime: EVENT_ROOM_ASSIGNMENT_QUERY_STALE_MS,
    refetchOnMount: true, // 전역 'always' 무시하고 stale 일 때만 — 모달 재마운트 루프 억제 의도 보존
  })
}
