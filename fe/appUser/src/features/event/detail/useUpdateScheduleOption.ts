import { updateScheduleOption } from '@repo/api/event-participant-self'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { eventsScheduleDataQueryKey } from '@/entities/event/queryKeys'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'
interface UpdateScheduleOptionParams {
  /** 옵션일정 세트 코드 (서버 정본: optionScheduleNo → optionScheduleCode) */
  optionScheduleCode: string
  optionScheduleItemNo: number
}

/**
 * 옵션일정 선택/변경 mutation
 * - updateScheduleOption (POST event/participant/self/updateScheduleOption)
 */
export const useUpdateScheduleOption = (eventCode: string | undefined) => {
  const queryClient = useQueryClient()

  return useMutation({
    // 멱등(옵션일정 선택을 고정값으로 덮어쓰기) — NETWORK/5xx 시 재시도 허용
    meta: { retryOnNetworkError: true },
    mutationFn: (params: UpdateScheduleOptionParams) =>
      updateScheduleOption({
        optionScheduleCode: params.optionScheduleCode,
        optionScheduleItemNo: params.optionScheduleItemNo,
      }),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.event.optionScheduleSelected)
      if (eventCode) {
        queryClient.invalidateQueries({ queryKey: eventsScheduleDataQueryKey(eventCode) })
      }
    },
  })
}
