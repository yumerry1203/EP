import { classifySystemError } from '@repo/api'
import { MutationCache, QueryCache, QueryClient } from '@tanstack/react-query'

import { getApiErrorMessage } from '@/shared/config/api'
import { haptic } from '@/shared/lib/haptic'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 전역 mutation meta 계약 — TanStack `Register` 로 타입 고정.
 * 타입 오류(`silent: 'true'`)를 tsc 단계에서 차단한다.
 * 소비처: 아래 MutationCache.onError (`silent`·`retryOnNetworkError`).
 * ※ errorFallback 폐기(2026-06-13) — API 에러 문구는 서버 담당. 폴백 없이 서버 message 그대로.
 */
declare module '@tanstack/react-query' {
  interface Register {
    mutationMeta: {
      /** 전역 에러 표시 opt-out — 특수 비즈 분기·의도적 무표시(주석 필수) */
      silent?: boolean
      /** 시스템 에러(NETWORK/5xx) 시 풀스크린 재시도 오버레이 — 멱등 mutation 만 */
      retryOnNetworkError?: boolean
    }
  }
}

/**
 * 앱 전역 TanStack Query 클라이언트 (단일 인스턴스)
 *
 * - QueryClientProvider 에 동일 인스턴스를 주입하기 위해 모듈 레벨에서 1회 생성
 * - 모듈 레벨에서 1회 실행되는 setup.ts(onAuthError 등)에서도 동일 인스턴스를 import 해
 *   `queryClient.clear()` 로 캐시 전체를 폐기할 수 있도록 분리한다.
 *
 * QueryCache·MutationCache onError
 * - 시스템 에러(`NETWORK_ERROR` / HTTP 5xx) 발생 시 풀스크린 오버레이(SystemErrorPage)로 라우팅한다.
 *   기획: APP_CM_04_P(네트워크) / APP_CM_06_P(일시적). 비즈 에러(4xx + biz code 등)는 통과.
 * - 재시도: query.fetch() / `mutation.meta.retryOnNetworkError === true` 인 idempotent mutation 만 opt-in.
 *   기본은 mutation 재시도 없음.
 *
 * defaultOptions (SWR 패턴)
 * - queries.retry: 1 — 실패 시 1회 자동 재시도
 * - queries.refetchOnWindowFocus: false — RN AppState focus 자동 재조회 방지 (Tab 화면은 useFocusEffect 로 명시적 처리)
 * - mutations.retry: 0 — mutation 은 멱등성 보장이 어렵기 때문에 재시도 금지
 */
const queryCache = new QueryCache({
  onError: (error, query) => {
    const sysType = classifySystemError(error)
    if (!sysType) return
    useSystemErrorStore.getState().show(sysType, () => query.fetch())
  },
})

const mutationCache = new MutationCache({
  onError: (error, variables, _context, mutation) => {
    // 0) 세션 변경(회사 전환·로그아웃)으로 폐기된 응답(epoch 불일치) — 정상 동작이므로 무음 처리.
    //    QueryCache 는 classifySystemError 가 null 이라 이미 무시되지만, mutation 은 toast 로 새므로 차단.
    // error 는 TanStack 의 Error 타입 — ApiError 직접 캐스트는 overlap 부족으로 불가하므로
    // code 만 구조적으로 좁혀 확인한다.
    if ((error as { code?: string })?.code === 'SESSION_SUPERSEDED') return

    // 1) 시스템 에러 + idempotent opt-in → 풀스크린 오버레이 재시도 (기존 동작 유지)
    const sysType = classifySystemError(error)
    if (sysType && mutation.meta?.retryOnNetworkError === true) {
      useSystemErrorStore
        .getState()
        .show(sysType, () =>
          (mutation as { execute: (vars: unknown) => Promise<unknown> }).execute(variables)
        )
      return
    }

    // 2) 전역 에러 표시 — 서버 message 그대로 (폴백 없음, 2026-06-13).
    //    API 에러 문구는 서버 담당 — 비즈 에러는 서버가 사용자용 message 를 항상 제공(실측 확정).
    //    message 부재(네트워크/5xx)는 위 1)·QueryCache 가 SystemErrorPage 로 처리 → toast 안 띄움.
    //    - meta.silent: 특수 분기 훅(biz code 분기·의도적 무표시)이 opt-out 후 자체 처리
    if (mutation.meta?.silent === true) return
    haptic.error()
    const message = getApiErrorMessage(error, '')
    if (message) useToastStore.getState().error(message)
  },
})

export const queryClient = new QueryClient({
  queryCache,
  mutationCache,
  defaultOptions: {
    queries: {
      staleTime: 0,
      refetchOnMount: 'always',
      retry: 1,
      refetchOnWindowFocus: false,
    },
    mutations: {
      retry: 0,
    },
  },
})
