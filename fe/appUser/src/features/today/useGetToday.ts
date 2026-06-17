import { getToday } from '@repo/api/today'
import { useQuery } from '@tanstack/react-query'

import { todayByDateQueryKey } from '@/entities/event/queryKeys'

/**
 * TODAY 탭에서 date slider 가 오늘 이외의 날짜로 이동했을 때 호출.
 */
export const useGetToday = (
  timestamp: string,
  eventCode: string,
  enabled: boolean,
) =>
  useQuery({
    queryKey: todayByDateQueryKey(timestamp, eventCode),
    queryFn: () => getToday({ timestamp, eventCode }),
    enabled,
    staleTime: 1000 * 60 * 5,
  })
