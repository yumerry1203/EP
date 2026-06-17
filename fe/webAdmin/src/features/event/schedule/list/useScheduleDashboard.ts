import { getEventScheduleDashboard } from '@repo/api/schedule'
import { useQuery } from '@tanstack/react-query'

import { useEventSelectionStore } from '@/entities/event/store'
import { scheduleKeys } from '@/features/event/schedule/queryKeys'

export const useScheduleDashboard = () => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useQuery({
    queryKey: scheduleKeys.dashboard(eventCode),
    queryFn: () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return getEventScheduleDashboard(eventCode)
    },
    enabled: !!eventCode,
  })
}
