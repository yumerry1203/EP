import {
  getEventOptionScheduleAutoAssignOrder,
  updateEventOptionScheduleAutoAssignOrder,
} from '@repo/api/event-option-schedule'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useCallback } from 'react'

import { scheduleKeys, useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * 미응답자 자동 배정 순서 조회 + 저장 훅
 * POST .../event/option-schedule/auto-assign/getEventOptionScheduleAutoAssignOrder
 * POST .../event/option-schedule/auto-assign/updateEventOptionScheduleAutoAssignOrder
 */
export const useAutoAssignOrder = (optionScheduleNo: number | undefined, enabled: boolean) => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()

  const query = useQuery({
    queryKey: scheduleKeys.autoAssignOrder(optionScheduleNo),
    queryFn: () => {
      if (optionScheduleNo == null)
        return Promise.reject(new Error('옵션 일정 세트가 선택되지 않았습니다.'))
      return getEventOptionScheduleAutoAssignOrder(optionScheduleNo)
    },
    enabled: enabled && optionScheduleNo != null,
  })

  const mutation = useMutation({
    mutationFn: (orderedItemNoList: number[]) => {
      if (optionScheduleNo == null) throw new Error('optionScheduleNo가 필요합니다.')
      return updateEventOptionScheduleAutoAssignOrder({
        optionScheduleNo,
        orderedItemNoList,
      })
    },
    onSuccess: () => invalidate(),
  })

  const { mutateAsync: saveAsync } = mutation

  const handleSave = useCallback(
    async (orderedItemNoList: number[]) => {
      try {
        await saveAsync(orderedItemNoList)
        await alert.success(MSG.schedule.option.autoAssignOrderSaved)
        return true
      } catch {
        return false
      }
    },
    [alert, saveAsync]
  )

  return {
    items: query.data,
    isLoading: query.isLoading,
    handleSave,
    isSaving: mutation.isPending,
  }
}
