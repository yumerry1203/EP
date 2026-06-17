import type { EventOptionScheduleItemCreateRequestV1 } from '@repo/api/event-option-schedule'
import { insertEventOptionScheduleItem } from '@repo/api/event-option-schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'

export const useInsertOptionScheduleItem = (onSuccess?: () => void) => {
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: (data: EventOptionScheduleItemCreateRequestV1) =>
      insertEventOptionScheduleItem(data),
  })
  const { mutateAsync } = mutation

  const submitCreate = useCallback(
    async (data: EventOptionScheduleItemCreateRequestV1) => {
      await mutateAsync(data)
      await invalidate()
      onSuccess?.()
    },
    [mutateAsync, invalidate, onSuccess]
  )

  return { ...mutation, submitCreate }
}
