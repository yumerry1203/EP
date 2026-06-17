/**
 * @repo/api 초기화 (setupApi)
 * 모듈 레벨에서 1회 실행 — app/_layout.tsx에서 import 시 즉시 동작
 * clientType: EXPO_PUBLIC_APP_PLATFORM (기본 'app'). env로 명시하여 Expo Go web 등 오동작 방지
 */
import { DEFAULT_PUBLIC_PATHS, setupApi } from '@repo/api'

import { authStorage } from '@/core/storage'
import { ENV } from '@/shared/config/env'
import { useAuthStore } from '@/shared/stores/authStore'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'

import { queryClient } from './queryClient'

setupApi({
  clientType: ENV.APP_PLATFORM,
  baseURL: ENV.API_BASE_URL,
  getAccessToken: () => authStorage.getToken(),
  getRefreshToken: () => authStorage.getRefreshToken(),
  getClientTimezone: () => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? null
    if (__DEV__ && tz) {
      // console.log(`[Timezone] X-Client-Timezone: ${tz} | ${new Date().toISOString()}`)
    }
    return tz
  },
  setTokens: async (at, rt) => {
    await Promise.all([authStorage.setToken(at), authStorage.setRefreshToken(rt)])
  },
  clearTokens: () => authStorage.clearAll(),
  /**
   * 세션 세대 번호 — 회사 전환·로그아웃 등으로 세션이 바뀌면 `authStorage`가 +1.
   * `@repo/api`가 요청 시 스냅샷 → 응답 시 번호가 바뀌었으면 SESSION_SUPERSEDED로 폐기해,
   * 전환 직전 이전 회사 요청의 늦은 응답이 새 회사 캐시에 섞이는 것을 막는다.
   * (webAdmin은 abort+epoch 병용 / appUser는 단일 프로세스라 epoch 단독으로 충분)
   */
  getAuthEpoch: () => authStorage.getAuthEpoch(),
  // 세션 진입(=응답이 새 세션을 수립)하는 경로는 epoch 스냅샷 대상에서 제외 — 자기 응답이 폐기되어
  // 로그인·전환이 깨지는 것을 방지(기본값 'login'에 loginToken·회사선택/전환 추가).
  noGlobalRequestAbortPaths: ['login', 'loginToken', 'getSelectClient', 'getSwitchClient'],
  /**
   * 자동 로그아웃 (refresh 실패 등) 처리
   * 1) authStorage.clearAll() — 토큰·디바이스 식별자 정리
   * 2) queryClient.clear() — 이전 사용자/회사 컨텍스트의 TanStack Query 캐시 전부 폐기
   *    (재로그인 직후 다른 사용자/회사 데이터가 화면에 잠시 노출되는 문제 방지)
   * 3) authStore.reset() — 인증 상태 초기화 → 레이아웃 가드가 /(auth)/login 으로 리다이렉트
   *
   * 수동 로그아웃은 features/myinfo/useLogout.ts 에서 동일 순서로 처리한다.
   */
  onAuthError: async () => {
    await authStorage.clearAll()
    queryClient.clear()
    useCheckinModalStore.getState().closeCheckin()
    useAuthStore.getState().reset()
  },
  // session/refresh를 공개 경로에 명시 — refresh.ts는 인터셉터를 우회하지만,
  // refreshToken() 공개 함수 경유 시 무한루프 방지
  publicPaths: [...DEFAULT_PUBLIC_PATHS, 'session/refresh'],
})
