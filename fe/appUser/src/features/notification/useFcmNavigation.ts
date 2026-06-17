import messaging, { type FirebaseMessagingTypes } from '@react-native-firebase/messaging'
import { useEffect } from 'react'

import { navigateToLandingUrl } from './navigateToLanding'

/**
 * FCM 푸시 **탭** → 화면 이동.
 *  - `getInitialNotification`: 종료(killed) 상태에서 탭해 앱 실행 — 최초 1회
 *  - `onNotificationOpenedApp`: 백그라운드 상태에서 탭
 *
 * data payload (알림톡과 **동일한 단일 스킴 URL 형식**):
 *   `{ link: "moggoji://landing?route=APP_HOME_0201_P&eventCode=..&scheduleCode=.." }`
 *   → `navigateToLandingUrl(link)`
 *
 * 앱 스킴 진입(알림톡)과 동일한 `navigateToLanding` 으로 수렴한다.
 * 비로그인 탭은 `navigateToLanding` 이 목표를 보류 저장(pendingLandingStore)했다가
 * 로그인 완료 시 복귀시킨다.
 */
const handleNotificationTap = (
  remoteMessage: FirebaseMessagingTypes.RemoteMessage | null
): void => {
  const link = remoteMessage?.data?.link
  if (typeof link !== 'string' || link.length === 0) return
  navigateToLandingUrl(link)
}

export const useFcmNavigation = (): void => {
  useEffect(() => {
    // 종료 상태에서 탭해 진입(콜드스타트) — 최초 1회
    void messaging().getInitialNotification().then(handleNotificationTap)
    // 백그라운드에서 탭
    const unsubscribe = messaging().onNotificationOpenedApp(handleNotificationTap)
    return () => unsubscribe()
  }, [])
}
