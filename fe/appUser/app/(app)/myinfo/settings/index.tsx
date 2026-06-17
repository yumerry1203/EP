import { SettingsPage } from '@/features/myinfo/settings/ui/SettingsPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const SettingsScreen = () => (
  <>
    <DetailHeader title="설정" />
    <SettingsPage />
  </>
)
SettingsScreen.displayName = 'SettingsScreen'

export default SettingsScreen
