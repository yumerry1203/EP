import { insertInitEventRoom } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useRef } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * POST .../event/room/insertInitEventRoom
 * 해당 일정의 모든 객실과 배정정보를 초기화한 뒤 객실 재등록 진행.
 * server-docs: { eventRoomStayNo, roomList } — roomList 빈 배열 전달 시 전체 삭제(재등록 준비).
 */
export const useEventRoomReRegister = (
  _eventCode: string | null,
  eventRoomStayNo: number | null,
  _stayDate: string,
  onSuccess: () => void
) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()
  const onSuccessRef = useRef(onSuccess)
  onSuccessRef.current = onSuccess

  const mutation = useMutation({
    mutationFn: async () => {
      if (eventRoomStayNo == null) throw new Error('숙박일 정보가 없습니다.')
      await insertInitEventRoom({ eventRoomStayNo, roomList: [] })
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  const handleReRegister = useCallback(async () => {
    const ok = await alert.confirm({
      title: MSG.room.reRegisterTitle,
      description: MSG.room.reRegisterDescription,
      confirmText: MSG.common.confirm,
      cancelText: MSG.common.cancel,
    })
    if (!ok) return
    try {
      await mutation.mutateAsync()
      onSuccessRef.current()
    } catch {
      // 에러는 MutationCache.onError 전역 핸들러가 처리
    }
  }, [alert, mutation])

  return { handleReRegister, isPending: mutation.isPending }
}
