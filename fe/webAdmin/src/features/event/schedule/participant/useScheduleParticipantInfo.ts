import { getEventScheduleParticipantRegisteredList } from '@repo/api/schedule'
import { useQuery } from '@tanstack/react-query'

import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import type { ParticipantInfo } from '@/features/event/schedule/types'

export const useScheduleParticipantInfo = (scheduleCode: string | undefined, open: boolean) => {
  const { data } = useQuery({
    queryKey: scheduleKeys.participantRegistered(scheduleCode),
    queryFn: () => {
      if (!scheduleCode) return Promise.reject(new Error('일정이 선택되지 않았습니다.'))
      return getEventScheduleParticipantRegisteredList({ eventScheduleCode: scheduleCode })
    },
    enabled: open && !!scheduleCode,
    select: (result): ParticipantInfo[] => result.list,
  })

  return { participants: data ?? [] }
}
