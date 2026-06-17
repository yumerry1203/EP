import { getApiErrorMessage } from '@repo/api'
import type { UserContextResponse } from '@repo/api/auth'
import { useQuery } from '@tanstack/react-query'
import { useEffect, useRef } from 'react'

import { useAlertStore } from '@/shared/hooks/useAlert'
import { isRateLimitApiError } from '@/shared/lib/apiErrorUtils'
import { fetchUserContext } from '@/shared/lib/auth/fetchUserContext'

import { useAuthStore } from './store'

/** 연속 refetch·동일 세션에서 알림 폭주 방지 */
const GET_ME_RATE_LIMIT_ALERT_COOLDOWN_MS = 45_000
const DEFAULT_RATE_LIMIT_MESSAGE = '요청이 많아 잠시 후 다시 시도해 주세요.'

/** invalidateQueries 등 prefix 매칭용 — 실제 쿼리 키는 `meQueryKey(authEpoch)` */
export const ME_QUERY_KEY = ['auth', 'context'] as const

/**
 * 로그아웃/재로그인·다탭 병합마다 증가하는 `authEpoch`를 키에 넣어,
 * 이전 계정의 getUserContext 캐시가 `syncFromMe`로 헤더·스토어를 덮어쓰지 않게 한다.
 */
export const meQueryKey = (authEpoch: number) => [...ME_QUERY_KEY, authEpoch] as const

/**
 * POST /session/getUserContext - 토큰 기반 사용자·조직 컨텍스트 조회
 */
export const useGetMe = (options?: { enabled?: boolean }) => {
  const enabled = options?.enabled ?? false
  const authEpoch = useAuthStore((s) => s.authEpoch)
  const rateLimitAlertAtRef = useRef(0)
  const lastSuccessMeRef = useRef<UserContextResponse | null>(null)
  const trackedEpochRef = useRef(authEpoch)
  if (trackedEpochRef.current !== authEpoch) {
    trackedEpochRef.current = authEpoch
    lastSuccessMeRef.current = null
  }

  const query = useQuery({
    queryKey: meQueryKey(authEpoch),
    queryFn: () => fetchUserContext(),
    enabled,
    meta: { silent: true },   // 429 rate-limit alert은 아래 useEffect에서 직접 처리
    /**
     * staleTime:0 + refetchOnMount:always → 탭 활성·라우트 재진입 시 항상 재조회(정합).
     * gcTime은 전역 기본(10분)을 둔다: 이전 성공 스냅샷을 유지해 429 등 일시 실패 시
     * 캐시가 즉시 비며 UI가 공백으로 떨어지는 것을 막는다(장기 "신선한 데이터"로 쓰지 않음).
     */
    staleTime: 0,
    refetchOnMount: 'always',
    /** 429는 재시도 시 서버 부하만 가중 — 알림만 하고 수동/다음 mount 리페치에 맡김 */
    retry: (failureCount, error) => {
      if (isRateLimitApiError(error)) return false
      return failureCount < 1
    },
    retryDelay: (failureCount) => Math.min(1000 * 2 ** failureCount, 30_000),
  })

  useEffect(() => {
    if (query.isSuccess && query.data) {
      lastSuccessMeRef.current = query.data
    }
  }, [query.isSuccess, query.data])

  // getState() 사용: syncFromMe는 Zustand 메서드로 stable하나,
  // 의존성 배열에서 제거해 exhaustive-deps 경고 원천 차단
  useEffect(() => {
    /**
     * 레이트리밋(429 등)으로 마지막 fetch가 실패한 동안은 `query.data`에 남은
     * 이전 성공 스냅샷으로 스토어를 덮어쓰지 않는다(다탭 persist·전환 직후 정합 유지).
     */
    if (query.isError && isRateLimitApiError(query.error)) return
    if (query.data) useAuthStore.getState().syncFromMe(query.data)
  }, [query.data, query.isError, query.error])

  useEffect(() => {
    if (!enabled) return
    if (!query.isError || !isRateLimitApiError(query.error)) return
    if (query.fetchStatus !== 'idle') return

    const now = Date.now()
    if (now - rateLimitAlertAtRef.current < GET_ME_RATE_LIMIT_ALERT_COOLDOWN_MS) return
    rateLimitAlertAtRef.current = now

    const msg = getApiErrorMessage(query.error, DEFAULT_RATE_LIMIT_MESSAGE).trim()
    // 예외: entities read-only 원칙의 의도적 우회 — 429 rate-limit 시
    // 사용자 알림이 필수이며, 호출 주체(entities)에서 직접 표시해야 누락 없음.
    // getState()로 구독 없이 명령형 호출만 수행(리렌더 영향 없음).
    void useAlertStore.getState().showAlert(msg.length > 0 ? msg : DEFAULT_RATE_LIMIT_MESSAGE)
  }, [enabled, query.isError, query.error, query.fetchStatus])

  const data =
    query.data ??
    (query.isError && isRateLimitApiError(query.error) ? lastSuccessMeRef.current : undefined) ??
    undefined

  return { ...query, data }
}
