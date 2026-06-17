import { updateCancelEvent, updateStateEvent } from '@repo/api/event'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import type { EventRow } from '@/entities/event/ui/EventListColumns'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { EVENT_LIST_QUERY_KEY } from '../queryKeys'
interface UseEventListActionsParams {
  clientNo: number | undefined
  onEdit: (row: EventRow) => void
}

/**
 * 전체 행사 조회 액션 모델 훅
 * - UI는 핸들러만 호출하고, 이동/뮤테이션/알림은 이 훅에서 처리
 */
export const useEventListActions = ({ clientNo, onEdit }: UseEventListActionsParams) => {
  const { alert } = useAlert()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const deleteEventMutation = useMutation({
    mutationFn: (eventCode: string) => updateStateEvent(eventCode),
  })

  const cancelEventMutation = useMutation({
    mutationFn: (eventCode: string) => updateCancelEvent(eventCode),
  })

  const invalidateEventList = useCallback(async () => {
    await queryClient.invalidateQueries({
      queryKey: [...EVENT_LIST_QUERY_KEY, clientNo],
    })
  }, [clientNo, queryClient])

  const handleMoveToSchedule = useCallback(
    (row: EventRow) => {
      void navigate({
        to: '/event/schedule/list',
        search: {
          eventCode: row.eventCode,
          eventNo: row.eventNo ?? undefined,
          startDate: row.startDate ?? undefined,
          endDate: row.endDate ?? undefined,
        },
      })
    },
    [navigate]
  )

  const handleMoveToMembers = useCallback(
    (row: EventRow) => {
      void navigate({
        to: '/event/member/list',
        search: {
          eventCode: row.eventCode,
          eventNo: row.eventNo ?? undefined,
          startDate: row.startDate ?? undefined,
          endDate: row.endDate ?? undefined,
        },
      })
    },
    [navigate]
  )

  const handleDeleteEvent = useCallback(
    async (row: EventRow) => {
      const ok = await alert.confirm({
        title: '',
        description: MSG.eventList.deleteConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return

      try {
        await deleteEventMutation.mutateAsync(row.eventCode)
        await alert.success(MSG.eventList.deleted)
        await invalidateEventList()
      } catch {
        // 에러 alert 는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, deleteEventMutation, invalidateEventList]
  )

  const handleCancelEvent = useCallback(
    async (row: EventRow) => {
      const ok = await alert.confirm({
        title: MSG.eventList.cancelConfirm,
        description: '',
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return

      try {
        await cancelEventMutation.mutateAsync(row.eventCode)
        await alert.success(MSG.eventList.canceled)
        await invalidateEventList()
      } catch {
        // 에러 alert 는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, cancelEventMutation, invalidateEventList]
  )

  const handleEditEvent = useCallback(
    (row: EventRow) => {
      onEdit(row)
    },
    [onEdit]
  )

  return {
    handleMoveToSchedule,
    handleMoveToMembers,
    handleDeleteEvent,
    handleCancelEvent,
    handleEditEvent,
  }
}
