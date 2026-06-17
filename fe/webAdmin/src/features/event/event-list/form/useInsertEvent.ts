import { insertEvent, type InsertEventRequest } from '@repo/api/event'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { EVENT_LIST_QUERY_KEY } from '../queryKeys'

/**
 * 행사 등록 모델 훅
 * - 성공/실패 알림과 캐시 무효화는 model 레이어에서 처리
 */
export const useInsertEvent = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (data: InsertEventRequest) => {
      if (!data.startDate || !data.endDate) {
        throw new Error('행사 일정을 확인해 주세요.')
      }
      return insertEvent(data)
    },
    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: EVENT_LIST_QUERY_KEY,
      })
      await alert.success(MSG.eventList.created)
    },
  })
}
