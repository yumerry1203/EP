import { NotiPage } from '@/features/notification/ui/NotiPage'
import { TabHeader } from '@/shared/ui/tab-header'

const NotiScreen = () => (
  <>
    <TabHeader title="알림" />
    <NotiPage />
  </>
)

NotiScreen.displayName = 'NotiScreen'

export default NotiScreen
