import { useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

export const EVENT_LIST_QUERY_KEY = ['event', 'list', 'EventListContent'] as const

export const eventListKeys = {
  all: EVENT_LIST_QUERY_KEY,
} as const

export const useInvalidateEventList = () => {
  const qc = useQueryClient()
  return useCallback(
    () => qc.invalidateQueries({ queryKey: EVENT_LIST_QUERY_KEY }),
    [qc]
  )
}
