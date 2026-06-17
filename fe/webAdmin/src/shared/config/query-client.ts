import { AUTH_ERROR_CODES, classifySystemError, parseApiError } from '@repo/api'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { env } from '@/shared/config/env'
import { useAlertStore } from '@/shared/hooks/useAlert'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'

/**
 * 전역 query/mutation meta 계약 — TanStack `Register` 로 타입 고정.
 * 오타·타입 오류(`silent: 'true'`)를 tsc 단계에서 차단한다.
 * 소비처: 아래 QueryCache/MutationCache.onError (`meta.silent`).
 */
declare module '@tanstack/react-query' {
  interface Register {
    queryMeta: { silent?: boolean }
    mutationMeta: { silent?: boolean }
  }
}

/** 인증 에러 여부 — 인터셉터가 이미 처리(refresh/redirect)하므로 alert 불필요 */
const isAuthError = (error: unknown): boolean => {
  const e = error as Partial<{ code: number | string; status: number }>
  const code = Number(e.code)
  if (e.status === 401 || e.status === 403) return true
  if (code >= AUTH_ERROR_CODES.JWT_ERROR.MIN && code <= AUTH_ERROR_CODES.JWT_ERROR.MAX) return true
  if (code === AUTH_ERROR_CODES.UNAUTHORIZED) return true
  return false
}

/**
 * 인터셉터가 의도적으로 생성하는 합성 에러코드 — alert 불필요(EH-M1).
 * - SESSION_SUPERSEDED: authEpoch 불일치로 폐기한 성공 응답
 * - REQUEST_ABORTED: AbortSignal(로그아웃/탭전환) 취소 요청
 */
const isSyntheticAuthCode = (code: string | number | undefined): boolean =>
  code === 'SESSION_SUPERSEDED' || code === 'REQUEST_ABORTED'

const showGlobalErrorAlert = (error: unknown): void => {
  if (env.VITE_MOCK_AUTH) return
  if (useSystemErrorStore.getState().type !== null) return
  if (isAuthError(error)) return
  const { code, message } = parseApiError(error)
  if (isSyntheticAuthCode(code)) return
  if (!message) return
  void useAlertStore.getState().showAlert(message)
}

const handleSystemError = (error: unknown, retry: () => void | Promise<unknown>): boolean => {
  if (env.VITE_MOCK_AUTH) return false
  const sysType = classifySystemError(error)
  if (!sysType) return false
  useSystemErrorStore.getState().show(sysType, retry)
  return true
}

/**
 * React Query 클라이언트 설정
 *
 * QueryCache/MutationCache onError
 * - 시스템 에러(`NETWORK_ERROR` / HTTP 5xx) → `SystemErrorPage` 오버레이 (appUser 동일)
 * - 비즈 에러(4xx + message) → Alert
 */
export const queryClient = new QueryClient({
  queryCache: new QueryCache({
    onError: (error, query) => {
      if (env.DEV) console.error('[QueryCache]', error)
      if (query.meta?.silent) return
      if (handleSystemError(error, () => query.fetch())) return
      showGlobalErrorAlert(error)
    },
  }),
  mutationCache: new MutationCache({
    onError: (error, variables, _context, mutation) => {
      if (env.DEV) console.error('[MutationCache]', error)
      if (mutation.meta?.silent) return
      if (handleSystemError(error, () => mutation.execute(variables))) {
        return
      }
      showGlobalErrorAlert(error)
    },
  }),
  defaultOptions: {
    queries: {
      // 데이터 정합성 우선(다중 관리자 환경) — appUser 와 동일하게 항상 fresh (2026-06 통일).
      // 도메인별 캐시는 훅에서 staleTime 명시로 opt-in (eventRoom 60초 등 — 사유 주석 필수).
      staleTime: 0,
      refetchOnMount: 'always',
      gcTime: 10 * 60 * 1000,
      retry: 1,
      retryDelay: (attemptIndex) => Math.min(1000 * 2 ** attemptIndex, 30000),
      networkMode: 'online',
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
    mutations: {
      retry: false,
    },
  },
})
