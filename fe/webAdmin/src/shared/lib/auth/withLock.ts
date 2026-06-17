/**
 * Web Locks API 기반 임계구역 직렬화 팩토리.
 * 미지원 브라우저는 락 없이 실행.
 */
const createWebLock =
  (lockName: string) =>
  async <T>(fn: () => Promise<T>): Promise<T> => {
    if (typeof navigator === 'undefined' || !('locks' in navigator) || !navigator.locks) {
      return fn()
    }
    return navigator.locks.request(lockName, { mode: 'exclusive' }, async () => fn())
  }

/** 다탭 refresh 임계구역 직렬화 (lockName: 'webadmin-auth-refresh') */
export const withRefreshLock = createWebLock('webadmin-auth-refresh')

/** 다탭 조직 전환 임계구역 직렬화 (lockName: 'webadmin-switch-client') */
export const withSwitchClientLock = createWebLock('webadmin-switch-client')
