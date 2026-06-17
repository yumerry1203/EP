import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'
import {
  deleteEventTransportAssignment,
  insertEventTransportAssignment,
} from '@repo/api/event-transport'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useAlert } from '@/shared/hooks/useAlert'

import { invalidateTransportQueries } from '../queryKeys'

/**
 * 교통수단 배정 일괄 저장 훅.
 * 삭제 diff → 등록 diff 순으로 처리.
 * 37404(REASSIGN_CONFIRM_REQUIRED) 발생 시 'reassign_required' 반환 — 호출부에서 재배정 UI 처리.
 */
export const useTransportAssignmentSave = (
  eventScheduleNo: number,
  eventTransportNo: number,
) => {
  const queryClient = useQueryClient()
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { alert } = useAlert()

  const insertMutation = useMutation({
    meta: { silent: true },
    mutationFn: (params: { userClientNoList: number[]; forceReassign: boolean }) => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return insertEventTransportAssignment({
        eventCode,
        eventScheduleNo,
        eventTransportNo,
        userClientNoList: params.userClientNoList,
        forceReassign: params.forceReassign,
      })
    },
  })

  const deleteMutation = useMutation({
    meta: { silent: true },
    mutationFn: (params: { userClientNoList: number[] }) =>
      deleteEventTransportAssignment({
        eventTransportNo,
        userClientNoList: params.userClientNoList,
      }),
  })

  const performSave = useCallback(
    async (params: {
      toAdd: number[]
      toRemove: number[]
      forceReassign?: boolean
    }): Promise<'success' | 'reassign_required'> => {
      try {
        if (params.toRemove.length > 0) {
          await deleteMutation.mutateAsync({ userClientNoList: params.toRemove })
        }
        if (params.toAdd.length > 0) {
          await insertMutation.mutateAsync({
            userClientNoList: params.toAdd,
            forceReassign: params.forceReassign ?? false,
          })
        }
        await invalidateTransportQueries(queryClient)
        return 'success'
      } catch (error) {
        const { code, message } = parseApiError(error)
        if (code === BIZ_ERROR_CODES.EVENT_TRANSPORT_REASSIGN_CONFIRM_REQUIRED) {
          // 부분 삭제가 이미 완료됐을 수 있으므로 즉시 캐시 무효화
          await invalidateTransportQueries(queryClient)
          return 'reassign_required'
        }
        // delete 성공 후 insert 실패 시에도 캐시를 서버 실제값과 동기화
        await invalidateTransportQueries(queryClient)
        if (message) void alert.error(message)
        throw error
      }
    },
    [insertMutation, deleteMutation, queryClient, alert],
  )

  return {
    performSave,
    isPending: insertMutation.isPending || deleteMutation.isPending,
  }
}
