import { type QueryClient, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import type { TransportSearchParams } from './TransportSearchForm'

/** 교통 일정 목록 TanStack Query prefix — list ↔ assignment 형제 참조 시 도메인 루트만 사용 */
export const TRANSPORT_SCHEDULE_LIST_QUERY_KEY = ['transport', 'schedule-list'] as const

/**
 * 교통 일정 목록 조회 빈 필터 — queryKey 에서 동일 레퍼런스 유지
 * (검색 초기화 등에서 동일 캐시 키 공유)
 */
export const TRANSPORT_SCHEDULE_LIST_EMPTY_FILTERS: TransportSearchParams = {}

/** 교통 배정 조회·뮤테이션 무효화용 prefix */
export const TRANSPORT_ASSIGNMENT_QUERY_KEY = ['transport', 'assignment'] as const

export const transportKeys = {
  all: ['transport'] as const,
  scheduleList: () => TRANSPORT_SCHEDULE_LIST_QUERY_KEY,
  assignment: () => TRANSPORT_ASSIGNMENT_QUERY_KEY,
} as const

export const invalidateTransportQueries = (qc: QueryClient) =>
  Promise.all([
    qc.invalidateQueries({ queryKey: TRANSPORT_SCHEDULE_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: TRANSPORT_ASSIGNMENT_QUERY_KEY }),
  ])

export const useInvalidateTransport = () => {
  const qc = useQueryClient()
  return useCallback(
    () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: TRANSPORT_SCHEDULE_LIST_QUERY_KEY }),
        qc.invalidateQueries({ queryKey: TRANSPORT_ASSIGNMENT_QUERY_KEY }),
      ]),
    [qc]
  )
}
