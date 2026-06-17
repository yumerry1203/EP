import { getEventOptionScheduleSet } from '@repo/api/event-option-schedule'
import { useQuery } from '@tanstack/react-query'

import { scheduleKeys } from '@/features/event/schedule/queryKeys'

export const useGetOptionScheduleSet = (
  optionScheduleNo: number | undefined,
  enabled: boolean
) =>
  useQuery({
    queryKey: scheduleKeys.optionSet(optionScheduleNo),
    queryFn: () => {
      if (optionScheduleNo == null) return Promise.reject(new Error('옵션 일정 세트가 선택되지 않았습니다.'))
      return getEventOptionScheduleSet(optionScheduleNo)
    },
    enabled: enabled && optionScheduleNo != null,
  })
