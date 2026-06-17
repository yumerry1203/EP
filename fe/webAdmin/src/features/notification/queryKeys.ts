import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { NOTIFICATION_LIST_QUERY_KEY } from '@/entities/notification/useNotificationListFetch'

export const notificationKeys = {
  all: ['notification'] as const,
  list: () => NOTIFICATION_LIST_QUERY_KEY,
} as const

export const useInvalidateNotification = () => {
  const qc = useQueryClient()
  return useCallback(
    () => qc.invalidateQueries({ queryKey: notificationKeys.all }),
    [qc],
  )
}
