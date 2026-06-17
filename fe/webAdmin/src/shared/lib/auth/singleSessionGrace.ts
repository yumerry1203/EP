/**
 * 조직 전환(`getSwitchClient`) 직후 서버가 권한 회수 MQ로 `force-logout` / `WEB_SINGLE_SESSION` 을 붙이면,
 * 다탭에서는 **전환을 수행하지 않은 탭**이 `isSwitchClientInProgress()` 로는 가려지지 않아 오탐 로그아웃이 난다.
 * 짧은 유예(ms) 동안 `WEB_SINGLE_SESSION` SSE 만 무시하고, storage·로그아웃 시 키는 정리한다.
 *
 * SSOT: `../server-docs/docs-api/event-catalog/force-logout-reason-messages.md` (시나리오 4 문구) ·
 * `user-authorization-revocation-design.md` (전환 시 revoke → SSE 경로).
 */
export const WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY = 'webadmin-web-single-session-grace-until'

// 서버 MQ 전달 지연(최대 ~5초) + 다탭 SSE 수신 지터(~2초) + 여유분 → 12초
const DEFAULT_GRACE_MS = 12_000

export const armWebSingleSessionGracePeriod = (durationMs: number = DEFAULT_GRACE_MS): void => {
  if (typeof window === 'undefined') return
  try {
    const proposed = Date.now() + durationMs
    const prevRaw = localStorage.getItem(WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY)
    const prev = prevRaw != null ? Number(prevRaw) : NaN
    const until = Number.isFinite(prev) && prev > proposed ? prev : proposed
    localStorage.setItem(WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY, String(until))
  } catch {
    /* private mode / quota */
  }
}

/** true 이면 `NotificationInit` 에서 `WEB_SINGLE_SESSION` force-logout 처리 생략 */
export const shouldIgnoreWebSingleSessionForceLogout = (): boolean => {
  if (typeof window === 'undefined') return false
  try {
    const raw = localStorage.getItem(WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY)
    if (raw == null) return false
    const until = Number(raw)
    if (!Number.isFinite(until)) {
      localStorage.removeItem(WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY)
      return false
    }
    if (Date.now() < until) return true
    localStorage.removeItem(WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY)
    return false
  } catch {
    return false
  }
}
