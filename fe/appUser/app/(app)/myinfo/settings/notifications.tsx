import { ScrollView } from 'react-native'

import { NotificationSettingsPage } from '@/features/myinfo/settings/ui/NotificationSettingsPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const NotificationSettingsScreen = () => {
  return (
    <>
      <DetailHeader title="알림 설정" />
      <ScrollView className="flex-1 bg-background" showsVerticalScrollIndicator={false}>
        <NotificationSettingsPage />
      </ScrollView>
    </>
  )
}
NotificationSettingsScreen.displayName = 'NotificationSettingsScreen'

export default NotificationSettingsScreen
