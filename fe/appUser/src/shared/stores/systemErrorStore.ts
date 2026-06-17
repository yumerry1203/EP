import type { SystemErrorType } from '@repo/api'
import { create } from 'zustand'

// SystemErrorType·classifySystemError 정본: @repo/api error-utils (web·app 공용 단일 정의)
// 기획 매핑: APP_CM_04_P(network) · APP_CM_06_P(temporary) — 비즈 에러는 toast/inline 유지

interface SystemErrorState {
  type: SystemErrorType | null
  /**
   * 재시도 핸들 — 풀스크린 [재시도] 버튼이 눌렸을 때 실행되는 함수.
   * TanStack Query 의 `query.fetch()` / `mutation.execute(variables)` 를 래핑한다.
   * 실패가 지속되면 다시 `show()` 가 호출돼 동일 화면을 유지한다.
   */
  retry: (() => void | Promise<unknown>) | null
  /** 재시도 진행 중 상태 — 버튼 로딩 표시용 */
  isRetrying: boolean
  show: (type: SystemErrorType, retry: () => void | Promise<unknown>) => void
  hide: () => void
  setRetrying: (v: boolean) => void
}

/**
 * 시스템 에러 풀스크린 오버레이 store
 *
 * - QueryCache·MutationCache `onError` 가 에러를 분류해 `show()` 호출
 * - `RootLayoutContent` 의 `SystemErrorPage` 오버레이가 `type` 값을 구독
 * - 재시도 성공 시 store 가 `hide()` 됨 (Query refetch 가 성공하면 별도 처리 없이 다음 사이클에서 자동 해제됨,
 *   다만 명시적 hide 를 위해 `MutationCache.onSuccess` 같은 곳에서 hide 호출 가능)
 */
export const useSystemErrorStore = create<SystemErrorState>((set) => ({
  type: null,
  retry: null,
  isRetrying: false,
  show: (type, retry) => set({ type, retry, isRetrying: false }),
  hide: () => set({ type: null, retry: null, isRetrying: false }),
  setRetrying: (v) => set({ isRetrying: v }),
}))
