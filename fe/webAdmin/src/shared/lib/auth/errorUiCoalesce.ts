/** 여러 탭에서 동시에 refresh 실패 시 알림·라우팅이 중복되지 않도록 짧은 윈도우로 UI 잠금 */
const AUTH_ERROR_UI_TS_KEY = 'webadmin-auth-error-ui-ts'
const AUTH_ERROR_UI_WINDOW_MS = 3500

/**
 * 다탭 인증 에러 UI 중복 억제 — check-and-mark 연산.
 * 호출 시 현재 시각을 localStorage에 기록한다(중복 호출 주의 — 같은 경로에서 2회 호출하면
 * 두 번째 호출은 3500ms 윈도우 내라 항상 true(억제)를 반환한다).
 * @returns true 이면 이 탭에서 알림·navigate 생략(다른 탭이 방금 처리 중)
 */
export const checkAndMarkAuthErrorUi = (): boolean => {
  if (typeof window === 'undefined') return false
  try {
    const now = Date.now()
    const last = Number(localStorage.getItem(AUTH_ERROR_UI_TS_KEY) ?? 0)
    if (now - last < AUTH_ERROR_UI_WINDOW_MS) return true
    localStorage.setItem(AUTH_ERROR_UI_TS_KEY, String(now))
    return false
  } catch {
    return false
  }
}
