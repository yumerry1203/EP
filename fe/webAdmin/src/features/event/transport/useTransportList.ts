import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'
import type {
  DeleteBulkEventTransportRequest,
  InsertEventTransportRequest,
  UpdateEventTransportRequest,
} from '@repo/api/event-transport'
import {
  deleteBulkEventTransport,
  insertEventTransport,
  updateEventTransport,
} from '@repo/api/event-transport'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { TRANSPORT_SCHEDULE_LIST_QUERY_KEY } from './queryKeys'

/** 교통수단 등록 — 성공 알림·캐시 무효화는 useTransportForm.handleSubmit에서 처리 */
export const useInsertTransport = (eventScheduleNo: number) => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useMutation({
    mutationFn: (data: Omit<InsertEventTransportRequest, 'eventCode' | 'eventScheduleNo'>) => {
      if (!eventCode) {
        return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      }
      return insertEventTransport({ ...data, eventCode, eventScheduleNo })
    },
  })
}

/** 교통수단 수정 — 성공 알림·캐시 무효화는 useTransportForm.handleSubmit에서 처리 */
export const useUpdateTransport = (eventScheduleNo: number) => {
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)

  return useMutation({
    mutationFn: (data: Omit<UpdateEventTransportRequest, 'eventScheduleNo'>) => {
      if (eventCode == null) {
        return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      }
      return updateEventTransport({ ...data, eventScheduleNo })
    },
  })
}

/** 교통수단 일괄 삭제  */
export const useDeleteBulkTransport = () => {
  const queryClient = useQueryClient()
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const { alert } = useAlert()

  const mutation = useMutation({
    mutationFn: (data: Omit<DeleteBulkEventTransportRequest, 'eventCode'>) => {
      if (eventCode == null) {
        return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      }
      const payload: DeleteBulkEventTransportRequest = {
        eventCode,
        eventScheduleNo: data.eventScheduleNo,
        eventTransportNoList: data.eventTransportNoList,
      }
      return deleteBulkEventTransport(payload)
    },
    meta: { silent: true },
    onError: (error) => {
      const { code, message } = parseApiError(error, '')
      if (code === BIZ_ERROR_CODES.EVENT_TRANSPORT_ALREADY_ASSIGNED) {
        void alert.error(MSG.transport.deleteBlockedAssigned)
        return
      }
      if (message) void alert.error(message)
    },
  })

  const handleDeleteSelected = useCallback(
    async (checkedIds: number[], eventScheduleNo: number, onSuccess?: () => void) => {
      if (checkedIds.length === 0) return
      if (eventCode == null) {
        void alert.info(MSG.transport.selectEventFirst)
        return
      }
      const ok = await alert.confirm({
        title: MSG.transport.deleteConfirmTitle,
        confirmText: MSG.common.delete,
        cancelText: MSG.common.cancel,
      })
      if (!ok) return
      try {
        await mutation.mutateAsync({ eventScheduleNo, eventTransportNoList: checkedIds })
        onSuccess?.()
        await alert.success(MSG.transport.deleted)
        queryClient.invalidateQueries({ queryKey: TRANSPORT_SCHEDULE_LIST_QUERY_KEY })
      } catch {
        // 에러 알림은 mutation onError에서 처리
      }
    },
    [alert, eventCode, mutation, queryClient]
  )

  return { ...mutation, handleDeleteSelected }
}
