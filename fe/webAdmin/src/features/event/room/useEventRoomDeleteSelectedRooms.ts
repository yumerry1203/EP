import { deleteBulkEventRoom } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'
import type { RoomCardItem } from '@/features/event/room/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * POST .../event/room/deleteBulkEventRoom — 선택 객실 다건 삭제.
 * server-docs: { eventRoomStayNo, eventRoomNoList, reasonText? }
 *
 * 객실 메타데이터 삭제 경로는 배정 취소와 달리 알림톡을 발송하지 않는다.
 */
export const useEventRoomDeleteSelectedRooms = (eventRoomStayNo: number | null) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()

  const mutation = useMutation({
    mutationFn: async (selectedRoomIds: number[]) => {
      if (eventRoomStayNo == null) {
        throw new Error('숙박일 정보가 없습니다.')
      }
      await deleteBulkEventRoom({
        eventRoomStayNo,
        eventRoomNoList: selectedRoomIds,
      })
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  /**
   * 빈 선택 guard + 배정 여부 confirm + 삭제 mutate 통합.
   * UI(RoomListColumn)는 이 핸들러만 호출하면 된다.
   */
  const handleDeleteSelectedRooms = useCallback(
    async (checkedIds: Set<number>, roomCards: RoomCardItem[]) => {
      const selectedRoomIds = [...checkedIds]
      if (selectedRoomIds.length === 0) {
        await alert.info(MSG.room.deleteSelectEmpty)
        return false
      }

      const selectedRooms = roomCards.filter((room) => selectedRoomIds.includes(room.id))
      const hasAssignedRoom = selectedRooms.some((room) => room.assigned > 0)

      if (hasAssignedRoom) {
        const ok = await alert.confirm({
          title: MSG.room.deleteAssignedTitle,
          description: MSG.room.deleteAssignedConfirm,
          confirmText: MSG.common.delete,
          cancelText: MSG.common.cancel,
        })
        if (!ok) return false
      } else {
        const ok = await alert.confirm({
          title: MSG.room.deleteConfirmTitle,
          confirmText: MSG.common.delete,
          cancelText: MSG.common.cancel,
        })
        if (!ok) return false
      }

      try {
        await mutation.mutateAsync(selectedRoomIds)
        await alert.success(MSG.room.deleted)
        return true
      } catch {
        // 에러는 MutationCache.onError 전역 핸들러가 처리
        return false
      }
    },
    [alert, mutation]
  )

  return {
    handleDeleteSelectedRooms,
    isPending: mutation.isPending,
  }
}
