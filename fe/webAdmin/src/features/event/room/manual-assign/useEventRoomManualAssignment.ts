import { getApiErrorMessage } from '@repo/api'
import { insertEventRoomAssignment } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * POST .../event/room/insertEventRoomAssignment — 객실 수동 배정.
 * 자연키 1-key (eventRoomStayNo + eventRoomNo) 만 서버 송신. `eventCode`는 호출 사이트 호환성용 보존 (가드 미사용).
 */
export const useEventRoomManualAssignment = (
  _eventCode: string | null,
  eventRoomStayNo: number | null,
  _stayDate: string | null
) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()

  const mutation = useMutation({
    // meta:silent + catch 직접 alert — 커스텀 fallback 메시지("객실 배정 가능 인원/상태 변경" 안내)가
    // 필요해 전역 MutationCache.onError 위임 대신 직접 처리. meta 제거 시 이중 표시 주의.
    meta: { silent: true },
    mutationFn: async (payload: {
      eventRoomNo: number
      userClientNoList: number[]
      forceAssign?: boolean
    }) => {
      if (eventRoomStayNo == null) {
        throw new Error('숙박일 정보가 없습니다.')
      }
      await insertEventRoomAssignment({
        eventRoomStayNo,
        eventRoomNo: payload.eventRoomNo,
        userClientNoList: payload.userClientNoList,
        forceAssign: payload.forceAssign,
      })
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  const handleAssignRoom = useCallback(
    async (payload: { eventRoomNo: number; userClientNoList: number[]; forceAssign?: boolean }) => {
      try {
        await mutation.mutateAsync(payload)
        await alert.success(MSG.room.manualAssigned)
        return true
      } catch (error) {
        // 본문은 서버 message 그대로(FE 폴백 없음), 제목만 FE 고정(실패 카테고리 표시)
        await alert.error(getApiErrorMessage(error, ''), MSG.room.manualAssignFailedTitle)
        return false
      }
    },
    [mutation, alert]
  )

  return {
    handleAssignRoom,
    isPending: mutation.isPending,
  }
}
