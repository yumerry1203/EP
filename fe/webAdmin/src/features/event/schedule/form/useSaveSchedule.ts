import type { InsertEventScheduleRequest, UpdateEventScheduleRequest } from '@repo/api/schedule'
import { insertEventSchedule, updateEventSchedule } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
export const useInsertSchedule = (onSuccess?: () => void) => {
  const invalidate = useInvalidateSchedule()

  return useMutation({
    mutationFn: (data: InsertEventScheduleRequest) => insertEventSchedule(data),
    onSuccess: async () => {
      await invalidate()
      onSuccess?.()
    },
  })
}

export const useUpdateSchedule = (onSuccess?: () => void) => {
  const invalidate = useInvalidateSchedule()

  return useMutation({
    mutationFn: (data: UpdateEventScheduleRequest) => updateEventSchedule(data),
    onSuccess: async () => {
      await invalidate()
      onSuccess?.()
    },
  })
}
