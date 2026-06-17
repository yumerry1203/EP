import type { NotificationListData, NotificationListItemDto } from '@repo/api/notification'
import { useQuery } from '@tanstack/react-query'

import { notificationQueryOptions } from './useNotificationListFetch'

/**
 * 알림 목록, 미읽음 수, 로딩/에러 상태
 *
 * `NotificationInit`가 동일 queryKey로 fetch한 캐시를 구독한다 (`enabled: false`).
 */
export const useNotifications = () => {
  const { data, status, isError, isFetching, error } = useQuery<NotificationListData>({
    ...notificationQueryOptions,
    enabled: false,
  })

  const notifications: NotificationListItemDto[] = data?.list ?? []
  const unreadCount = data?.unreadCountCurrentClient ?? 0

  // 서버가 단일 페이지(최대 99건)만 제공하므로 페이지네이션 stub 없음.
  return {
    notifications,
    unreadCount,
    isLoading: status === 'pending' && isFetching,
    isError,
    error,
  }
}
