import { DEFAULT_PUBLIC_PATHS, parseApiError, setupApi } from '@repo/api'
import type { ApiError } from '@repo/api/types'

import {
  warnIfWebAdminPlatformIsNotWeb,
  WEBADMIN_GATEWAY_CLIENT_TYPE,
} from '@/app/config/authProductScope'
import { router } from '@/app/router/router'
import { useAuthStore } from '@/entities/auth/store'
import { env, ENV } from '@/shared/config/env'
import { useAlertStore } from '@/shared/hooks/useAlert'
import { checkAndMarkAuthErrorUi } from '@/shared/lib/auth/errorUiCoalesce'
import { runRefreshOnce } from '@/shared/lib/auth/refreshManager'
import { getApiRequestAbortSignal } from '@/shared/lib/auth/requestScope'
import {
  clearAuthStorageOnly,
  getAccessToken,
  getPhysicalDiskUserId,
  getRefreshTokenFromAuthPersist,
  isAuthForeignKickedInThisTab,
  pickRefreshTokenForApi,
  withPersistWriteSuppressed,
} from '@/shared/lib/auth/storage'
import { isSwitchClientInProgress } from '@/shared/lib/auth/switchClientState'
import { withRefreshLock } from '@/shared/lib/auth/withLock'

import { resyncAuthFromLocalPersistIfDiskHasNewerRt } from './authResyncFromDisk'
import { installMockHttpAdapterIfEnabled } from './installMockHttpAdapter'

warnIfWebAdminPlatformIsNotWeb(ENV.APP_PLATFORM)

let _authErrorHandling = false
/** `clearTokens` 안에서 디스크 병합으로 이미 맞췄을 때 `onAuthError`→`clearAuth` 생략 */
let _skipNextOnAuthErrorClear = false

/**
 * refresh 진입부 RT 선택.
 * foreign-kick 탭은 공용 localStorage 의 RT 가 다른 계정 소유이므로
 * refresh 시도 자체를 막는다 — `clearTokens`·`onAuthError` 의 foreign-kick
 * 가드와 대칭으로 진입 전 early-return.
 */
const pickCurrentRefreshToken = (): string | null => {
  if (isAuthForeignKickedInThisTab()) return null
  return pickRefreshTokenForApi(
    useAuthStore.getState(),
    getRefreshTokenFromAuthPersist(),
    getPhysicalDiskUserId()
  )
}

setupApi({
  clientType: WEBADMIN_GATEWAY_CLIENT_TYPE,
  baseURL: ENV.API_BASE_URL,
  getAccessToken,
  getRefreshToken: pickCurrentRefreshToken,
  peekRefreshTokenForSupersedeCheck: pickCurrentRefreshToken,
  /** 다 탭 Web Locks + 동일 탭 in-flight 단일화 — RT 회전 서버에서 refresh 경쟁 완화 */
  wrapTokenRefreshExecution: (fn) => withRefreshLock(() => runRefreshOnce(fn)),
  setTokens: (at, rt) => {
    useAuthStore.getState().setTokens(at, rt)
  },
  /**
   * refresh 실패 등: 키 제거 직후 `authEpoch` 증가 — `onAuthError`→`clearAuth` 전에 도착하는
   * in-flight 응답이 동일 epoch로 성공 처리되는 것을 막음. 이후 `clearAuth`에서 한 번 더 증가.
   *
   * `webadmin-auth-foreign-kick`(레거시) 직후 401/refresh 실패 등: `clearAuthStorageOnly` / `clearAuth` 는
   * **공용** localStorage 를 지우므로 **다른 탭의 정상 로그인(04)까지** 날릴 수 있어 스킵.
   */
  clearTokens: async (context) => {
    if (env.VITE_MOCK_AUTH) return
    if (isAuthForeignKickedInThisTab()) {
      useAuthStore.setState((s) => ({ authEpoch: s.authEpoch + 1 }))
      return
    }
    // refresh.ts가 전달한 RT — 실제 POST /session/refresh 에 사용된 토큰
    const rtUsedForRefresh = context?.lastRefreshTokenUsed ?? null
    // yield 전 메모리 RT 캡처 — storage 이벤트가 yield 중 다른 탭 세션의 RT를 동기화했는지 감지
    const memRtBeforeYield = useAuthStore.getState().refreshToken
    // 다른 탭 `setAuth`가 같은 이벤트 루프의 나중 microtask — 한 틱 양보 후 persist 재확인
    // (같은 탭에서는 window.storage 이벤트 미발생)
    await new Promise((r) => setTimeout(r, 0))
    if (resyncAuthFromLocalPersistIfDiskHasNewerRt()) {
      _skipNextOnAuthErrorClear = true
      return
    }
    // 다른 탭이 yield 전에 새 RT를 disk에 썼고 storage 이벤트로 메모리 RT도 동기화된 경우:
    // diskRt와 실제 사용된 RT를 비교 — storage 이벤트가 memRt를 갱신해도 정확히 감지
    const diskRtAfterYield = getRefreshTokenFromAuthPersist()
    const baselineRt = rtUsedForRefresh ?? memRtBeforeYield
    if (diskRtAfterYield != null && diskRtAfterYield !== baselineRt) {
      _skipNextOnAuthErrorClear = true
      return
    }
    withPersistWriteSuppressed(() => {
      clearAuthStorageOnly()
      useAuthStore.setState((s) => ({ authEpoch: s.authEpoch + 1 }))
    })
  },
  getRequestAbortSignal: getApiRequestAbortSignal,
  getAuthEpoch: () => useAuthStore.getState().authEpoch,
  onAuthError: async (err?: ApiError) => {
    if (env.VITE_MOCK_AUTH) return
    if (isAuthForeignKickedInThisTab()) {
      return
    }
    if (_skipNextOnAuthErrorClear) {
      _skipNextOnAuthErrorClear = false
      return
    }
    // 조직 전환 진행 중: getUserContext 재시도 대기 동안 다른 API의 refresh가 429를 받아도
    // clearAuth로 이어지지 않도록 차단 — 전환 완료 후 정상 상태 복원을 기다린다
    if (isSwitchClientInProgress()) return
    await new Promise((r) => setTimeout(r, 0))
    if (resyncAuthFromLocalPersistIfDiskHasNewerRt()) {
      return
    }
    if (_authErrorHandling) return
    _authErrorHandling = true
    try {
      useAuthStore.getState().clearAuth()
      if (typeof window === 'undefined' || router.state.location.pathname === '/') {
        return
      }
      await router.navigate({ to: '/' })
      if (!checkAndMarkAuthErrorUi()) {
        const serverMsg = err != null ? parseApiError(err, '').message.trim() : ''
        const message = serverMsg || '로그인이 만료되었습니다. 다시 로그인해 주세요.'
        void useAlertStore.getState().showAlert(message)
      }
    } finally {
      _authErrorHandling = false
    }
  },
  // 비인증 API — 토큰 없이 호출되므로 JWT 에러 핸들러에서 제외
  // auth-process.md Gateway public paths 기준 (DEFAULT_PUBLIC_PATHS) + webAdmin 전용
  publicPaths: [
    ...DEFAULT_PUBLIC_PATHS,
    // refresh는 RT로 호출 — AT 만료 인터셉터가 refresh를 다시 refresh하는 무한 루프 방지
    'session/refresh',
    // 페이지뷰 로깅: 비로그인 페이지에서도 호출됨 — 401 인터셉터의 refresh/리다이렉트 진입 방지
    'log/insertPageView',
  ],
  onForbidden: () => {
    void router.navigate({ to: '/error/403' })
  },
})

installMockHttpAdapterIfEnabled()
