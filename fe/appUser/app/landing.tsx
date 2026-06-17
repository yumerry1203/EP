import { useLocalSearchParams } from 'expo-router'
import { useEffect } from 'react'
import { View } from 'react-native'

import { navigateToLanding } from '@/features/notification/navigateToLanding'

/**
 * 앱 스킴 딥링크 진입점 — `moggoji://landing?route=KEY&eventCode=..&scheduleCode=..`
 *
 * 알림톡 등 **외부 채널**은 FCM data payload 를 못 실으므로 화면키(route)를 스킴 URL 로 전달한다.
 * 이 라우트가 FCM 푸시와 **동일한 `navigateToLanding`** 으로 수렴시켜 목적 화면으로 replace 한다.
 * 자체 UI 는 없다(즉시 치환).
 */
const LandingRedirect = () => {
  const { route, eventCode, scheduleCode } = useLocalSearchParams<{
    route?: string
    eventCode?: string
    scheduleCode?: string
  }>()

  useEffect(() => {
    navigateToLanding(route, { eventId: eventCode, scheduleId: scheduleCode }, { replace: true })
  }, [route, eventCode, scheduleCode])

  return <View />
}
LandingRedirect.displayName = 'LandingRedirect'

export default LandingRedirect
