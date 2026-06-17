import { getEventScheduleParticipantRegisteredList } from '@repo/api/schedule'
import { useQuery } from '@tanstack/react-query'

import { eventsScheduleParticipantsQueryKey } from '@/entities/event/queryKeys'

/**
 * 일정 등록 참가자 목록 조회 (운영자 전용 — EVENT_SCHEDULE_VIEW 권한)
 *
 * @param eventScheduleCode 일정 코드 (`ScheduleItem.id`)
 * @returns participants(`{ userClientNo, name }` 목록), isLoading
 */
export const useGetScheduleParticipants = (eventScheduleCode: string | undefined) => {
  const query = useQuery({
    queryKey: eventsScheduleParticipantsQueryKey(eventScheduleCode),
    queryFn: () =>
      getEventScheduleParticipantRegisteredList({ eventScheduleCode: eventScheduleCode! }),
    enabled: !!eventScheduleCode,
    staleTime: 1000 * 60 * 3,
  })

  const participants = (query.data?.list ?? []).map((p) => ({
    userClientNo: p.userClientNo,
    name: p.nickname,
  }))

  return {
    participants,
    isLoading: query.isPending,
  }
}
