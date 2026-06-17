import { type EventSearchRequest } from '@repo/api/event'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

import { fetchEventList } from '@/shared/lib/auth/fetchEventList'

import { EVENT_LIST_QUERY_KEY } from '../queryKeys'

/**
 * 전체 행사 조회 페이지 — POST /event/getEventList
 */
export const useEventListPageQuery = (
  clientNo: number | undefined,
  searchParams: EventSearchRequest,
  searchSeq: number
) =>
  useQuery({
    queryKey: [...EVENT_LIST_QUERY_KEY, clientNo, searchParams, searchSeq] as const,
    queryFn: () => fetchEventList(searchParams),
    placeholderData: keepPreviousData,
    enabled: clientNo != null,
  })
