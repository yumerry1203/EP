import type { EventOptionScheduleItemUpdateRequestV1 } from '@repo/api/event-option-schedule'
import { updateEventOptionScheduleItem } from '@repo/api/event-option-schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'

export const useUpdateOptionScheduleItem = (onSuccess?: () => void) => {
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: (data: EventOptionScheduleItemUpdateRequestV1) =>
      updateEventOptionScheduleItem(data),
  })
  const { mutateAsync } = mutation

  const submitUpdate = useCallback(
    async (data: EventOptionScheduleItemUpdateRequestV1) => {
      await mutateAsync(data)
      await invalidate()
      await onSuccess?.()
    },
    [mutateAsync, invalidate, onSuccess]
  )

  return { ...mutation, submitUpdate }
}
