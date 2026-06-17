import type { NotificationListData } from '@repo/api/notification'
import { getNotificationList } from '@repo/api/notification'
import { useQuery } from '@tanstack/react-query'
export const NOTIFICATION_LIST_QUERY_KEY = ['notification', 'list'] as const

/**
 * SSE 실패·탭 비활성 등 대비 폴백 폴링(선택). 기본은 끔 — 이벤트로 invalidate.
 * 필요 시 ENV 등으로 간격만 조정.
 */
export const NOTIFICATION_POLLING_INTERVAL_MS = false as const

export const notificationQueryOptions = {
  queryKey: NOTIFICATION_LIST_QUERY_KEY,
  queryFn: getNotificationList,
  staleTime: Infinity,
  refetchOnMount: false, // SSE invalidate 기반 — mount 강제 재조회는 설계 무효화 (전역 'always' opt-out)
  refetchOnWindowFocus: false,
  refetchInterval: NOTIFICATION_POLLING_INTERVAL_MS,
  refetchIntervalInBackground: false,
  gcTime: 0, // 로그아웃·세션 종료 시 알림 캐시를 즉시 GC (이전 세션 알림 잔존 방지)
  meta: { silent: true },   // 헤더 백그라운드 조회 — 에러 시 사일런트
}

/**
 * 알림 목록 조회 (React Query 단일 페이지, 최대 99건)
 *
 * - `NotificationInit`에서 `enabled: true`로 초기 로드
 * - 헤더 드롭다운 등은 동일 queryKey 캐시만 구독 (`enabled: false`)
 */
export const useNotificationListFetch = (enabled: boolean) => {
  return useQuery<NotificationListData>({
    ...notificationQueryOptions,
    enabled,
  })
}
