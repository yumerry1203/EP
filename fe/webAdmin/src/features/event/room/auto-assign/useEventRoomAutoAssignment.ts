import { insertEventRoomAutoAssignment } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'

/**
 * POST .../event/room/insertEventRoomAutoAssignment — 객실 자동 배정.
 * 자연키 1-key (eventRoomStayNo) 만 서버 송신. `eventCode`는 호출 사이트 호환성용 보존 (가드 미사용).
 */
export const useEventRoomAutoAssignment = (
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
      await insertEventRoomAutoAssignment({ eventRoomStayNo })
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  const { mutateAsync } = mutation

  const runAutoAssignment = useCallback(async () => {
    try {
      await mutateAsync()
    } catch {
      // 에러 alert: MutationCache.onError 전역 핸들러
    }
  }, [mutateAsync])

  return {
    runAutoAssignment,
    isPending: mutation.isPending,
  }
}
