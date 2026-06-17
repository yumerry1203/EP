import { updateStateEventOptionScheduleSet } from '@repo/api/event-option-schedule'
import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { toOptionScheduleSetDeleteRequest } from './optionScheduleDeletePayload'

/** 옵션일정 세트 삭제 — confirm → mutate(OAS fat VO) → success alert (공유 전) */
export const useDeleteOptionScheduleSet = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: (set: EventOptionScheduleSetListItem) =>
      updateStateEventOptionScheduleSet(toOptionScheduleSetDeleteRequest(set)),
  })
  const { mutateAsync: deleteOptionSetAsync } = mutation

  const handleDeleteOptionScheduleSet = useCallback(
    async (optionSet: EventOptionScheduleSetListItem) => {
      const confirmed = await alert.confirm({
        description: MSG.schedule.option.setDeleteConfirm,
        confirmText: MSG.common.delete,
        cancelText: MSG.common.cancel,
      })
      if (!confirmed) return
      try {
        await deleteOptionSetAsync(optionSet)
        await invalidate()
        await alert.success(MSG.schedule.deleted)
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, deleteOptionSetAsync, invalidate]
  )

  return { handleDeleteOptionScheduleSet, isDeletingOptionSet: mutation.isPending }
}
