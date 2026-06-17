import { getEventOptionScheduleItem } from '@repo/api/event-option-schedule'
import { useQuery } from '@tanstack/react-query'

import { scheduleKeys } from '@/features/event/schedule/queryKeys'

export const useGetOptionScheduleItem = (
  optionScheduleItemNo: number | undefined,
  enabled: boolean
) =>
  useQuery({
    queryKey: scheduleKeys.optionItem(optionScheduleItemNo),
    queryFn: () => {
      if (optionScheduleItemNo == null || optionScheduleItemNo <= 0) return Promise.reject(new Error('옵션 일정 항목이 선택되지 않았습니다.'))
      return getEventOptionScheduleItem(optionScheduleItemNo)
    },
    enabled: enabled && optionScheduleItemNo != null && optionScheduleItemNo > 0,
  })
