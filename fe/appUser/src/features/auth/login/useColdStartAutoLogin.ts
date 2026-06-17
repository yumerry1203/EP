import messaging from '@react-native-firebase/messaging'
import { type LoginStepResponseV1, loginToken, refresh } from '@repo/api/auth'
import { updateFcmToken } from '@repo/api/device'
import { useEffect } from 'react'

import { getDeviceIdForApiBody } from '@/core/deviceId'
import { authStorage } from '@/core/storage'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'
import { useAuthStore } from '@/shared/stores/authStore'

/** ApiError(HTTP 403) 판별 — 글로벌 인터셉터는 403에서 refresh를 안 하므로 여기서 직접 처리 */
const isForbiddenError = (error: unknown): boolean =>
  typeof error === 'object' && error !== null && (error as { status?: number }).status === 403

/**
 * Cold Start 재인증 직후 FCM 토큰 1회 동기화.
 * `loginToken` 은 신규 `/login` 과 달리 fcmToken 을 보내지 않으므로,
 * 앱 종료 중 토큰이 회전돼 onTokenRefresh 를 놓친 경우의 유일한 복구 지점이다. 실패는 silent.
 */
const syncFcmTokenSafe = async (): Promise<void> => {
  try {
    const token = await messaging().getToken()
    if (token) await updateFcmToken(token)
  } catch {
    // 권한 없음·시뮬레이터·네트워크 실패 등 — FCM 유실 허용, 크래시 방지 우선
  }
}

/**
 * Cold Start loginToken 호출.
 * 403(저장된 AT 만료/무효 등) 응답이면 → 저장된 RT로 `/session/refresh` → 새 AT·RT 저장 → loginToken 1회 재시도.
 * (글로벌 인터셉터는 403을 권한오류로 보고 refresh를 안 하므로, 자동로그인 진입에서만 별도 처리)
 */
const requestLoginTokenWithRefresh = async (deviceId: string): Promise<LoginStepResponseV1> => {
  try {
    return await loginToken(deviceId)
  } catch (error) {
    if (!isForbiddenError(error)) throw error
    const rt = await authStorage.getRefreshToken()
    if (!rt) throw error
    const refreshed = await refresh(rt)
    // Cold Start = 자동로그인 ON → 새 토큰도 SecureStore 영구 저장
    await authStorage.setSession(refreshed.accessToken, refreshed.refreshToken, true)
    return loginToken(deviceId)
  }
}

/**
 * Cold Start 자동로그인 진입 (app/_layout.tsx 루트에서 1회 마운트).
 * - SecureStore에 토큰 없음(미로그인/OFF였음/로그아웃) → 미인증 → 로그인 화면
 * - 토큰 있음(자동로그인 ON) → `loginToken` 재인증(403이면 저장된 RT로 refresh 후 1회 재시도)
 *   → `applyAppLoginStepResult`가 stepNo로 분기 (99=완료→today / 2~5=회사선택·참가·단체복·일정 화면)
 * - 재인증 실패(refresh까지 실패 등) → 방어적으로 미인증 처리 → 로그인 화면
 */
export const useColdStartAutoLogin = () => {
  const setAuthenticated = useAuthStore((s) => s.setAuthenticated)
  const setLoading = useAuthStore((s) => s.setLoading)

  useEffect(() => {
    const run = async () => {
      try {
        const hasPersistedToken = await authStorage.hydrateFromSecureStore()
        if (!hasPersistedToken) {
          setAuthenticated(false)
          return
        }
        const deviceId = await getDeviceIdForApiBody()
        const result = await requestLoginTokenWithRefresh(deviceId)
        await applyAppLoginStepResult(result, { persistTokens: true })
        // loginToken 은 fcmToken 미전송 — 재인증 성공 후 현재 토큰 1회 동기화 (fire-and-forget)
        void syncFcmTokenSafe()
      } catch {
        // loginToken·refresh 모두 실패 → 방어적으로 미인증 확정 (인터셉터 onAuthError도 정리)
        setAuthenticated(false)
      } finally {
        setLoading(false)
      }
    }
    void run()
  }, [setAuthenticated, setLoading])
}
