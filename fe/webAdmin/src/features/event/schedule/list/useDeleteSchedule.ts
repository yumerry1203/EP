import type { EventScheduleDeleteRequest, ScheduleListItem } from '@repo/api/schedule'
import { updateStateEventSchedule } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/** `ScheduleListItem` → fat VO (OAS required 7 + optional 2). 서버는 eventScheduleCode 단독도 허용하나 현행 FE는 full VO 전송 유지 */
const toDeleteRequest = (item: ScheduleListItem): EventScheduleDeleteRequest => ({
  eventScheduleCode: item.eventScheduleCode,
  eventDate: item.eventDate,
  startDatetime: item.startDatetime,
  endDatetime: item.endDatetime,
  scheduleType: item.scheduleType,
  scheduleName: item.scheduleName,
  departurePlaceName: item.departurePlaceName ?? '',
  departureLatitude: item.departureLatitude ?? 0,
  departureLongitude: item.departureLongitude ?? 0,
})

/** 일정 삭제 — confirm → mutate → success alert */
export const useDeleteSchedule = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)

  const mutation = useMutation({
    mutationFn: (rawItem: ScheduleListItem) => {
      if (!selectedEventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return updateStateEventSchedule(toDeleteRequest(rawItem))
    },
    onSuccess: () => invalidate(),
  })
  const { mutateAsync: deleteScheduleAsync } = mutation

  const handleDeleteSchedule = useCallback(
    async (rawItem: ScheduleListItem) => {
      const confirmed = await alert.confirm({
        description: MSG.schedule.deleteConfirm,
        confirmText: MSG.common.delete,
        cancelText: MSG.common.cancel,
      })
      if (!confirmed) return
      try {
        await deleteScheduleAsync(rawItem)
        await alert.success(MSG.schedule.deleted)
      } catch {
        // 실패 시 성공 alert 미표시. 에러 alert 는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, deleteScheduleAsync]
  )

  return { handleDeleteSchedule, isDeleting: mutation.isPending }
}
