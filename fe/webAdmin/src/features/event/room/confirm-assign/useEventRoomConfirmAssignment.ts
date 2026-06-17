import { updateConfirmEventRoomAssignment } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'

/**
 * POST .../event/room/updateConfirmEventRoomAssignment — 객실 배정 확정
 */
export const useEventRoomConfirmAssignment = (
  _eventCode: string | null,
  eventRoomStayNo: number | null,
  _stayDate: string | null,
) => {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async () => {
      if (eventRoomStayNo == null) {
        throw new Error('숙박일 정보가 없습니다.')
      }
      await updateConfirmEventRoomAssignment({ eventRoomStayNo })
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  const { mutateAsync } = mutation

  const confirmAssignment = useCallback(async () => {
    try {
      await mutateAsync()
    } catch {
      // 에러 alert: MutationCache.onError 전역 핸들러
    }
  }, [mutateAsync])

  return {
    confirmAssignment,
    isPending: mutation.isPending,
  }
}
