import { updateNotificationRead } from '@repo/api/notification'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { NOTI_LIST_QUERY_KEY } from './queryKeys'

/**
 * 단건 읽음 처리
 *
 * - 서버는 readYn='Y' 인 알림에 재호출도 정상 처리 가정 (멱등)
 * - 디자인엔 읽음/안읽음 시각 차이 없음 — 백엔드 상태 동기화 목적
 * - 실패 시 사일런트 ("자세히 보기" navigate 가 더 중요한 UX)
 * - 성공 시 invalidate 로 카운트·readYn 최신화
 */
export const useMarkNotiRead = () => {
  const queryClient = useQueryClient()

  return useMutation({
    // 멱등(readYn='Y' 토글, 두 번째 호출 no-op) — NETWORK/5xx 시 재시도 허용.
    // silent: 실패 시 사일런트가 의도 (전역 onError toast opt-out — navigate UX 우선)
    meta: { retryOnNetworkError: true, silent: true },
    mutationFn: (notificationNo: number) => updateNotificationRead(notificationNo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: NOTI_LIST_QUERY_KEY })
    },
  })
}
