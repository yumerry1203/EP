import IconNavArrowDown from '@assets/images/common/icon_arrow_down.svg'
import { Pressable,ScrollView, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'
import { Text } from '@/shared/ui/text'

import { useSettingsPage } from '../useSettingsPage'
import { CompanyInfoBlock } from './CompanyInfoBlock'

const ChevronRight = () => (
  <IconNavArrowDown
    width={20}
    height={20}
    style={{ transform: [{ rotate: '-90deg' }] }}
  />
)

ChevronRight.displayName = 'ChevronRight'

interface SettingsRowProps {
  label: string
  onPress: () => void
  rightContent?: React.ReactNode
  showBorder?: boolean
}

const SettingsRow = ({
  label,
  onPress,
  rightContent,
  showBorder = true,
}: SettingsRowProps) => {
  const { sw } = useDesignScale()
  return (
  <Pressable
    onPress={onPress}
    style={{ height: sw(60) }}
    className={cn('flex-row items-center justify-between px-6 bg-background', showBorder && 'border-b border-input')}
    accessibilityRole="button"
    accessibilityLabel={label}
  >
    <Text variant="m-7" className="text-foreground">{label}</Text>
    {rightContent ?? <ChevronRight />}
  </Pressable>
)
}

SettingsRow.displayName = 'SettingsRow'

export const SettingsPage = () => {
  const {
    // appVersion,
    locationPermission,
    // realtimeStatusPermission,
    handleNotificationSettingsClick,
    handleLocationClick,
    // handleRealtimeStatusClick,
    handleOrgWithdrawalClick,
    handleTermsClick,
    handlePrivacyClick,
    getPermissionText,
  } = useSettingsPage()
  const { sw } = useDesignScale()
  return (
    <ScrollView
      className="flex-1 bg-muted"
      contentContainerStyle={{ padding: sw(24), paddingBottom: 0 }}
      showsVerticalScrollIndicator={false}
    >
      {/* 알림 섹션 */}
      <View className="gap-4"  style={{ marginBottom: sw(40) }}>
        <Text variant="m-4" className="text-foreground">알림</Text>
        <View className="bg-background rounded-lg overflow-hidden">
          <SettingsRow label="알림 설정" onPress={handleNotificationSettingsClick} showBorder={false} />
        </View>
      </View>

      {/* 권한 섹션 */}
      <View className="gap-4" style={{ marginBottom: sw(40) }}>
        <Text variant="m-4" className="text-foreground">권한</Text>
        <View className="bg-background rounded-lg overflow-hidden">
          <SettingsRow
            label="위치"
            onPress={handleLocationClick}
            showBorder={false}
            rightContent={
              <View className="flex-row items-center gap-2">
                <Text variant="m-9" className="text-primary">{getPermissionText(locationPermission)}</Text>
                <ChevronRight />
              </View>
            }
          />
          {/* <SettingsRow
            label="실시간 현황"
            onPress={handleRealtimeStatusClick}
            showBorder={false}
            rightContent={
              <View className="flex-row items-center gap-2">
                <Text variant="m-9" className="text-primary">
                  {getPermissionText(realtimeStatusPermission)}
                </Text>
                <ChevronRight />
              </View>
            }
          /> */}
        </View>
      </View>

      {/* 기타 섹션 */}
      <View className="gap-4" style={{marginBottom: sw(20)}}>
        <Text variant="m-4" className="text-foreground">기타</Text>
        <View className="bg-background rounded-lg overflow-hidden">
          <SettingsRow label="조직 탈퇴 신청" onPress={handleOrgWithdrawalClick} />
          <SettingsRow label="서비스 이용약관" onPress={handleTermsClick} />
          <SettingsRow label="개인정보처리 방침" onPress={handlePrivacyClick} showBorder={false} />
        </View>
      </View>

      {/* 앱 버전 */}
      {/* <View className="mt-6 items-center">
        <Text variant="m-11" className="text-gray-1">앱 버전 {appVersion}</Text>
      </View> */}
      <CompanyInfoBlock />
    </ScrollView>
  )
}

SettingsPage.displayName = 'SettingsPage'
