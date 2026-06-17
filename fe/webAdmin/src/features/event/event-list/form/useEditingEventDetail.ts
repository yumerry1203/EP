import { useQuery } from '@tanstack/react-query'

import { eventDetailQueryKey, fetchEventDetailForCache } from '@/entities/event/useGetEventDetail'

export const useEditingEventDetail = (
  eventCode: string | null | undefined,
  enabled: boolean
) =>
  useQuery({
    queryKey: eventDetailQueryKey(eventCode),
    queryFn: () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return fetchEventDetailForCache(eventCode)
    },
    enabled: enabled && !!eventCode,
    refetchOnMount: 'always',
  })
