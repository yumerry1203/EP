import { updateStateEventOptionScheduleItem } from '@repo/api/event-option-schedule'
import type { EventOptionScheduleSetListItemItem } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { toOptionScheduleItemDeleteRequest } from './optionScheduleDeletePayload'

/** 옵션일정 아이템 삭제 — confirm → mutate(OAS fat VO) → success alert (공유 전) */
export const useDeleteOptionScheduleItem = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: (item: EventOptionScheduleSetListItemItem) =>
      updateStateEventOptionScheduleItem(toOptionScheduleItemDeleteRequest(item)),
  })
  const { mutateAsync: deleteOptionItemAsync } = mutation

  const handleDeleteOptionScheduleItem = useCallback(
    async (optionItem: EventOptionScheduleSetListItemItem) => {
      const confirmed = await alert.confirm({
        description: MSG.schedule.option.itemDeleteConfirm,
        confirmText: MSG.common.delete,
        cancelText: MSG.common.cancel,
      })
      if (!confirmed) return
      try {
        await deleteOptionItemAsync(optionItem)
        await invalidate()
        await alert.success(MSG.schedule.deleted)
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, deleteOptionItemAsync, invalidate]
  )

  return { handleDeleteOptionScheduleItem, isDeletingOption: mutation.isPending }
}
