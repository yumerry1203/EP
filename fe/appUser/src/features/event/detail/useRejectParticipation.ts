import { updateRejectEventInvite } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { EVENTS_QUERY_KEY_BASE, eventsParticipantDetailQueryKey } from '@/entities/event/queryKeys'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 행사 상세 — 참가 거절 mutation
 * — API: `POST /app/v1/mypage/updateRejectEventInvite`
 * — pending-events 의 `useRejectEventInvite` 와 같은 API 를 호출하지만, 상세 화면이
 *   참가자 상세(`eventsParticipantDetailQueryKey`) 캐시를 갱신해야 해 별도 분리.
 */
export const useRejectParticipation = (eventId: string, userClientNo: number | undefined) => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (eventCode: string) => updateRejectEventInvite(eventCode),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.event.participationRejected)
      void queryClient.invalidateQueries({ queryKey: EVENTS_QUERY_KEY_BASE })
      if (userClientNo != null) {
        void queryClient.invalidateQueries({
          queryKey: eventsParticipantDetailQueryKey(eventId, userClientNo),
        })
      }
    },
  })
}
