import { updateEvent, type UpdateEventRequest } from '@repo/api/event'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { eventDetailQueryKey } from '@/entities/event/useGetEventDetail'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { EVENT_LIST_QUERY_KEY } from '../queryKeys'
export type UpdateEventMutationInput = UpdateEventRequest & {
  previousStartDate?: string
  previousEndDate?: string
}

const toUpdateEventRequest = ({
  previousStartDate: _ps,
  previousEndDate: _pe,
  ...request
}: UpdateEventMutationInput): UpdateEventRequest => request

/**
 * 행사 수정 모델 훅
 * - 성공/실패 알림과 캐시 무효화는 model 레이어에서 처리
 */
export const useUpdateEvent = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (data: UpdateEventMutationInput) => updateEvent(toUpdateEventRequest(data)),
    onSuccess: async (_, variables) => {
      await queryClient.invalidateQueries({
        queryKey: EVENT_LIST_QUERY_KEY,
      })
      await queryClient.invalidateQueries({
        queryKey: eventDetailQueryKey(variables.eventCode),
      })
      await alert.success(MSG.eventList.updated)
    },
  })
}
