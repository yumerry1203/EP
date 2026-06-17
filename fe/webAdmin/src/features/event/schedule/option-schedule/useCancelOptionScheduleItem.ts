import { updateCancelEventOptionScheduleItem } from '@repo/api/event-option-schedule'
import type { EventOptionScheduleSetListItemItem } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { toOptionScheduleItemDeleteRequest } from './optionScheduleDeletePayload'

/** 옵션일정 아이템 취소(공유 후) — confirm → mutate(OAS fat VO) → success alert */
export const useCancelOptionScheduleItem = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: (item: EventOptionScheduleSetListItemItem) =>
      updateCancelEventOptionScheduleItem(toOptionScheduleItemDeleteRequest(item)),
  })
  const { mutateAsync: cancelOptionItemAsync } = mutation

  const handleCancelOptionScheduleItem = useCallback(
    async (optionItem: EventOptionScheduleSetListItemItem) => {
      const confirmed = await alert.confirm({
        description: MSG.schedule.option.itemCancelConfirm,
        confirmText: MSG.common.cancel,
        cancelText: MSG.common.close,
      })
      if (!confirmed) return
      try {
        await cancelOptionItemAsync(optionItem)
        await invalidate()
        await alert.success(MSG.schedule.canceled)
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, cancelOptionItemAsync, invalidate]
  )

  return { handleCancelOptionScheduleItem, isCancelingOption: mutation.isPending }
}
