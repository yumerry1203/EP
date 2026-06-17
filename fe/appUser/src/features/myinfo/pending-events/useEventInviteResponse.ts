import { updateAcceptEventInvite, updateRejectEventInvite } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { invalidateEventInviteQueries } from '@/features/myinfo/queryKeys'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 행사 초대 수락 mutation
 * — API: `POST /app/v1/mypage/updateAcceptEventInvite`
 */
export const useAcceptEventInvite = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (eventCode: string) => updateAcceptEventInvite(eventCode),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.eventInvite.accepted)
      invalidateEventInviteQueries(queryClient)
    },
  })
}

/**
 * 행사 초대 거절 mutation
 * — API: `POST /app/v1/mypage/updateRejectEventInvite`
 */
export const useRejectEventInvite = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (eventCode: string) => updateRejectEventInvite(eventCode),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.eventInvite.rejected)
      invalidateEventInviteQueries(queryClient)
    },
  })
}
