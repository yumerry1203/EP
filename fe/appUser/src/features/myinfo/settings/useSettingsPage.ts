import Constants from 'expo-constants'
import * as Location from 'expo-location'
import { useRouter } from 'expo-router'
import { useCallback, useEffect, useState } from 'react'
import { AppState, Linking } from 'react-native'

import { toHref } from '@/shared/lib/router'
/**
 * 설정 페이지 상태 관리 hook
 */
export const useSettingsPage = () => {
  const router = useRouter()

  // 앱 버전
  const appVersion = Constants.expoConfig?.version ?? '-'

  // 권한 상태
  const [locationPermission, setLocationPermission] = useState(false)
  // @todo 실시간 현황(백그라운드 위치) 기능 활성화 시 realtimeStatusPermission state + getBackgroundPermissionsAsync 복원
  const checkPermissions = useCallback(async () => {
    const fg = await Location.getForegroundPermissionsAsync()
    setLocationPermission(fg.status === 'granted')
  }, [])

  useEffect(() => {
    void checkPermissions()

    const sub = AppState.addEventListener('change', (next) => {
      if (next === 'active') {
        void checkPermissions()
      }
    })
    return () => sub.remove()
  }, [checkPermissions])

  const handleNotificationSettingsClick = () => {
    router.push(toHref('/(app)/myinfo/settings/notifications'))
  }

  const handleLocationClick = () => {
    void Linking.openSettings()
  }

  const handleRealtimeStatusClick = () => {
    void Linking.openSettings()
  }

  const handleOrgWithdrawalClick = () => {
    router.push(toHref('/(app)/myinfo/settings/withdrawal'))
  }

  const handleTermsClick = () => {
    router.push(toHref('/(app)/myinfo/settings/terms'))
  }

  const handlePrivacyClick = () => {
    router.push(toHref('/(app)/myinfo/settings/privacy'))
  }

  const getPermissionText = (isAllowed: boolean) => (isAllowed ? '허용' : '비허용')

  return {
    appVersion,
    locationPermission,
    handleNotificationSettingsClick,
    handleLocationClick,
    handleRealtimeStatusClick,
    handleOrgWithdrawalClick,
    handleTermsClick,
    handlePrivacyClick,
    getPermissionText,
  }
}
