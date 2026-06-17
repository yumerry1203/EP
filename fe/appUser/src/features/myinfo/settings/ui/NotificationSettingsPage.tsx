import IconTooltip from '@assets/images/common/icon_tooltip_gray.svg'
import { View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { Switch } from '@/shared/ui/switch'
import { Text } from '@/shared/ui/text'

import { useNotificationSettings } from '../useNotificationSettings'
export const NotificationSettingsPage = () => {
  const { sw } = useDesignScale()
  const {
    promotionEnabled,
    setPromotionEnabled,
    appPushEnabled,
    setAppPushEnabled,
    smsEnabled,
    setSmsEnabled,
    emailEnabled,
    setEmailEnabled,
  } = useNotificationSettings()

  return (
    <View className="p-6">
      <Text variant="m-4" className="text-foreground">알림 목록</Text>

      {/* 프로모션/이벤트 알림 수신 */}
      <View className="flex-row items-center justify-between mt-6">
        <Text variant="m-7" className="text-foreground">프로모션/이벤트 알림 수신</Text>
        <Switch checked={promotionEnabled} onValueChange={setPromotionEnabled} />
      </View>

      {/* 정보 박스 */}
      <View className="flex-row items-start gap-1 px-3 py-2 mt-6 bg-muted rounded-md">
        <IconTooltip width={24} height={24} />
        <Text variant="m-11" className="text-gray-3 flex-1">
          행사 관련 알림은 수신 설정에 상관없이 발송됩니다.
        </Text>
      </View>

      {/* 구분선 */}
      <View className="h-px bg-border" style={{ marginVertical: sw(40) }} />

      {/* 알림 설정 */}
      <View className="gap-6">
        <Text variant="m-4" className="text-foreground">알림 설정</Text>

        {/* 앱 푸시 */}
        <View className="flex-row items-center justify-between">
          <Text variant="m-7" className="text-foreground">앱 푸시</Text>
          <Switch checked={appPushEnabled} onValueChange={setAppPushEnabled} />
        </View>

        {/* 문자(SMS/LMS) */}
        <View className="flex-row items-center justify-between">
          <Text variant="m-7" className="text-foreground">문자(SMS/LMS)</Text>
          <Switch checked={smsEnabled} onValueChange={setSmsEnabled} />
        </View>

        {/* 이메일 */}
        <View className="flex-row items-center justify-between">
          <Text variant="m-7" className="text-foreground">이메일</Text>
          <Switch checked={emailEnabled} onValueChange={setEmailEnabled} />
        </View>
      </View>
    </View>
  )
}

NotificationSettingsPage.displayName = 'NotificationSettingsPage'
