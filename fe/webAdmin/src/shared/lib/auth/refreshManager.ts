/**
 * 동일 탭에서 refresh 본문이 중복 실행되지 않도록 in-flight Promise를 공유한다.
 * `@repo/api` 인터셉터는 탭마다 `isRefreshing` 큐가 있으나, 향후 다른 진입점이 생길 때를 대비한 방어층.
 */
let refreshPromise: Promise<unknown> | null = null

export const runRefreshOnce = <T>(fn: () => Promise<T>): Promise<T> => {
  if (!refreshPromise) {
    refreshPromise = (async () => {
      try {
        return await fn()
      } finally {
        refreshPromise = null
      }
    })()
  }
  return refreshPromise as Promise<T>
}
