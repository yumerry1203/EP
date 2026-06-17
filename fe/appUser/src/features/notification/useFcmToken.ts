import messaging from '@react-native-firebase/messaging'
import { updateFcmToken } from '@repo/api/device'
import { useEffect } from 'react'

import { useIsAuthenticated } from '@/shared/stores/authStore'

/**
 * FCM 토큰 회전 동기화 (app/_layout.tsx RootLayoutContent 마운트)
 *
 * - 앱 실행 중 토큰이 회전(onTokenRefresh)하면 서버에 갱신, cleanup 에서 구독 해제
 * - 최초 row 생성·신규 로그인 시 토큰 전달은 `/login` deviceInfo UPSERT 담당
 * - 앱 종료 중 회전돼 onTokenRefresh 를 놓친 토큰은 콜드스타트 자동로그인(useColdStartAutoLogin)이 1회 복구
 *   (`loginToken` 은 fcmToken 을 보내지 않으므로) — 이 훅은 즉시 sync 를 하지 않아 신규 로그인 중복 호출이 없다
 * - updateFcmToken 실패는 silent (FCM 유실 허용, 크래시 방지 우선)
 */
export const useFcmToken = (): void => {
  const isAuthenticated = useIsAuthenticated()

  useEffect(() => {
    if (!isAuthenticated) return

    const unsubscribe = messaging().onTokenRefresh((token) => {
      if (__DEV__) console.info('[FCM] tokenRefresh', token)
      void updateFcmToken(token).catch(() => undefined)
    })

    return () => {
      unsubscribe()
    }
  }, [isAuthenticated])
}
