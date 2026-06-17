import { useState } from 'react'

/**
 * 알림 설정 페이지 상태 관리 hook
 */
export const useNotificationSettings = () => {
  const [promotionEnabled, setPromotionEnabled] = useState(false)
  const [appPushEnabled, setAppPushEnabled] = useState(true)
  const [smsEnabled, setSmsEnabled] = useState(true)
  const [emailEnabled, setEmailEnabled] = useState(true)

  return {
    promotionEnabled,
    setPromotionEnabled,
    appPushEnabled,
    setAppPushEnabled,
    smsEnabled,
    setSmsEnabled,
    emailEnabled,
    setEmailEnabled,
  }
}
