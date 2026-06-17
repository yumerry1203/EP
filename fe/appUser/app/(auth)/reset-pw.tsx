import { SafeAreaView } from 'react-native-safe-area-context'

import { ResetPwPage } from '@/features/auth/find/ui/ResetPwPage'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

const ResetPwScreen = () => (
  <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
    <AuthPageHeader title="비밀번호 재설정" />
    <ResetPwPage />
  </SafeAreaView>
)
ResetPwScreen.displayName = 'ResetPwScreen'

export default ResetPwScreen
