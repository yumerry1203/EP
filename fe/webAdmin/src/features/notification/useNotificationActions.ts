import { getApiErrorMessage } from '@repo/api'
import type { NotificationListData } from '@repo/api/notification'
import { updateAllNotificationRead, updateNotificationRead } from '@repo/api/notification'
import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { NOTIFICATION_LIST_QUERY_KEY } from '@/entities/notification/useNotificationListFetch'
import { useAlert } from '@/shared/hooks/useAlert'

export const useNotificationActions = (unreadCount: number) => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()

  // 예외: 낙관적 업데이트 사용 — 프로젝트 표준은 금지(webAdmin/CLAUDE.md §mutation 패턴)이나,
  // 알림 읽음은 SSE 재조회까지의 시각적 지연을 줄이기 위해 의도적으로 유지(실패 시 롤백).
  // 다른 뮤테이션에 낙관적 업데이트를 추가하려면 CLAUDE.md 에 사유를 명시할 것.
  const withOptimisticUpdate = useCallback(
    async (
      updater: (old: NotificationListData) => NotificationListData,
      apiCall: () => Promise<unknown>
    ) => {
      const previous = queryClient.getQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY)
      queryClient.setQueryData<NotificationListData>(NOTIFICATION_LIST_QUERY_KEY, (old) => {
        if (!old) return old
        return updater(old)
      })
      try {
        await apiCall()
      } catch (err) {
        queryClient.setQueryData(NOTIFICATION_LIST_QUERY_KEY, previous)
        // 에러 문구는 서버 message 그대로(FE 폴백 없음)
        const message = getApiErrorMessage(err, '')
        if (message) void alert.error(message)
      }
    },
    [queryClient, alert]
  )

  const handleMarkAsRead = useCallback(
    (notificationNo: number) => {
      if (!Number.isFinite(notificationNo)) return

      void withOptimisticUpdate(
        (old) => {
          let nextUnread = old.unreadCountCurrentClient
          const list = old.list.map((row) => {
            if (row.notificationNo !== notificationNo) return row
            if (row.readYn === 'N' && nextUnread > 0) nextUnread -= 1
            return { ...row, readYn: 'Y' as const }
          })
          return {
            ...old,
            list,
            unreadCountCurrentClient: nextUnread,
          }
        },
        () => updateNotificationRead(notificationNo)
      )
    },
    [withOptimisticUpdate]
  )

  const handleMarkAllAsRead = useCallback(async () => {
    if (unreadCount === 0) return

    await withOptimisticUpdate(
      (old) => ({
        ...old,
        list: old.list.map((row) => ({ ...row, readYn: 'Y' as const })),
        unreadCountCurrentClient: 0,
      }),
      () => updateAllNotificationRead()
    )
  }, [withOptimisticUpdate, unreadCount])

  return { handleMarkAsRead, handleMarkAllAsRead }
}
