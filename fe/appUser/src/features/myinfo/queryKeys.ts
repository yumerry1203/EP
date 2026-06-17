import type { QueryClient } from '@tanstack/react-query'

import { EVENTS_QUERY_KEY_BASE } from '@/entities/event/queryKeys'

/** myinfo 도메인 queryKey 상수 — invalidate 일관성 보장 */

export const MYINFO_QUERY_KEY_BASE = ['myinfo'] as const
export const MYINFO_DETAIL_QUERY_KEY = ['myinfo', 'detail'] as const
export const MYINFO_PENDING_EVENTS_QUERY_KEY = ['myinfo', 'pending-events'] as const
export const MYINFO_ORG_SELECTION_QUERY_KEY = ['myinfo', 'org-selection'] as const
export const MYINFO_EVENT_SUMMARY_QUERY_KEY = ['myinfo', 'event-summary'] as const

/**
 * 행사 초대 응답(수락/거절) 후 영향 도메인 일괄 무효화.
 * accept/reject 양쪽에서 동일 3종을 나열하다 한쪽만 누락되는 실수 방지.
 */
export const invalidateEventInviteQueries = (queryClient: QueryClient): void => {
  void queryClient.invalidateQueries({ queryKey: MYINFO_PENDING_EVENTS_QUERY_KEY })
  void queryClient.invalidateQueries({ queryKey: EVENTS_QUERY_KEY_BASE })
  void queryClient.invalidateQueries({ queryKey: MYINFO_EVENT_SUMMARY_QUERY_KEY })
}
