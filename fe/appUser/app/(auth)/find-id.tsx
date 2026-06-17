import { SafeAreaView } from 'react-native-safe-area-context'

import { FindIdPage } from '@/features/auth/find/ui/FindIdPage'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

const FindIdScreen = () => (
  <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
    <AuthPageHeader title="아이디 찾기" />
    <FindIdPage />
  </SafeAreaView>
)
FindIdScreen.displayName = 'FindIdScreen'

export default FindIdScreen
