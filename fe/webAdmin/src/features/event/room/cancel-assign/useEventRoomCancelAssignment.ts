import { deleteEventRoomAssignment } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * POST .../event/room/deleteEventRoomAssignment — 객실 배정 취소.
 * server-docs: { eventRoomStayNo, userClientNoList, reasonText? }
 */
export const useEventRoomCancelAssignment = (
  _eventCode: string | null,
  eventRoomStayNo: number | null,
  _stayDate: string | null
) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()

  const mutation = useMutation({
    mutationFn: async ({
      userClientNoList,
      reasonText,
    }: {
      userClientNoList: number[]
      reasonText?: string
    }) => {
      if (eventRoomStayNo == null) {
        throw new Error('숙박일 정보가 없습니다.')
      }
      await deleteEventRoomAssignment({
        eventRoomStayNo,
        userClientNoList,
        reasonText,
      })
    },
    onSuccess: async () => {
      await alert.success(MSG.room.cancelAssigned)
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  const { mutateAsync } = mutation

  const cancelAssignment = useCallback(
    async (params: { userClientNoList: number[]; reasonText?: string }) => {
      try {
        await mutateAsync(params)
      } catch {
        // 에러 alert: MutationCache.onError 전역 핸들러
      }
    },
    [mutateAsync]
  )

  return {
    cancelAssignment,
    isPending: mutation.isPending,
  }
}
