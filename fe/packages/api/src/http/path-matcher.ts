/**
 * publicPaths / skipPaths 매칭 — segment 기반 정확 매칭
 *
 * - path가 '/'로 끝나면 prefix 매칭 (예: 'mobileAuth/', 'signup/')
 * - 그 외는 URL segment 끝 매칭 (예: 'login' → '/v1/login' ✅, '/v1/login/getUserContext' ❌)
 *
 * includes() 방식의 substring 과매칭 방지:
 *   'login' → /v1/login/getUserContext 과매칭 제거
 */
export const isMatchedPath = (url: string, paths: string[]): boolean =>
  paths.some((path) => {
    if (path.endsWith('/')) return url.includes(path)
    return url.endsWith(`/${path}`) || url.includes(`/${path}?`)
  })
