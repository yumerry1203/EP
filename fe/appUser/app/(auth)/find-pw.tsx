import { SafeAreaView } from 'react-native-safe-area-context'

import { FindPwPage } from '@/features/auth/find/ui/FindPwPage'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

const FindPwScreen = () => (
  <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
    <AuthPageHeader title="비밀번호 찾기" />
    <FindPwPage />
  </SafeAreaView>
)
FindPwScreen.displayName = 'FindPwScreen'

export default FindPwScreen
