/**
 * Zustand persist 미들웨어의 localStorage 재기록 억제 팩토리.
 *
 * 문제: StorageEvent 수신 탭에서 setState 시 persist 미들웨어가
 * localStorage를 재기록 → 원본 탭에 StorageEvent 재전파 → ping-pong 사이클.
 *
 * 해결: setState 호출 범위 중에만 setItem/removeItem을 no-op으로 만든다.
 *
 * 사용처:
 *  - masking store: createPersistWriteSuppressor() — 모든 키 억제
 *  - auth storage:  별도 구현(_persistWriteSuppressed + onlyKey 패턴) — foreign-kick 가드와 얽혀 있어 이 팩토리 미사용
 */
export interface PersistWriteSuppressor {
  /**
   * fn 실행 동안 suppression 플래그를 세팅한다. fn의 반환값을 그대로 전달.
   * try/finally로 항상 플래그를 해제한다.
   */
  run: <T>(fn: () => T) => T
  /**
   * 현재 suppression 중이면 true. onlyKey가 지정된 경우 key가 일치할 때만 true.
   * Zustand StateStorage.setItem/removeItem 내부에서 사용한다.
   */
  shouldSkip: (key: string) => boolean
}

export const createPersistWriteSuppressor = (opts?: { onlyKey?: string }): PersistWriteSuppressor => {
  let suppressed = false
  return {
    run: <T>(fn: () => T): T => {
      suppressed = true
      try {
        return fn()
      } finally {
        suppressed = false
      }
    },
    shouldSkip: (key: string): boolean =>
      suppressed && (opts?.onlyKey == null || key === opts.onlyKey),
  }
}
