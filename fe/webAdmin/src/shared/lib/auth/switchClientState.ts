/** 동일 탭 중복 조직 전환 방지 플래그 */
let _switchClientInProgress = false

/**
 * 다탭 전환 감지용 localStorage 키.
 * 값 = `Date.now()` 타임스탬프. 전환 완료 시 제거.
 * 다른 탭이 force-logout SSE를 받았을 때 이 키가 존재하면 억제.
 */
const SWITCH_IN_PROGRESS_LS_KEY = 'webadmin-switch-client-in-progress'
/** localStorage 플래그가 이 시간 이상 오래되면 무시 (탭 크래시 보호) */
const SWITCH_IN_PROGRESS_TTL_MS = 30_000

/** 조직 전환 진행 중 여부 — 현재 탭 플래그 + 다탭 localStorage 둘 다 확인 */
export const isSwitchClientInProgress = (): boolean => {
  if (_switchClientInProgress) return true
  try {
    const ts = localStorage.getItem(SWITCH_IN_PROGRESS_LS_KEY)
    if (ts != null && Date.now() - Number(ts) < SWITCH_IN_PROGRESS_TTL_MS) return true
  } catch { /* private browsing / SecurityError */ }
  return false
}

/** 조직 전환 시작/종료 시 모듈 플래그 + localStorage 동기화 */
export const setSwitchClientInProgress = (value: boolean): void => {
  _switchClientInProgress = value
  try {
    if (value) {
      localStorage.setItem(SWITCH_IN_PROGRESS_LS_KEY, String(Date.now()))
    } else {
      localStorage.removeItem(SWITCH_IN_PROGRESS_LS_KEY)
    }
  } catch { /* private browsing / SecurityError */ }
}
