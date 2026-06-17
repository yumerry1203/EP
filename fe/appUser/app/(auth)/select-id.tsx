import { SafeAreaView } from 'react-native-safe-area-context'

import { SelectIdForm } from '@/features/auth/find/ui/SelectIdForm'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

const SelectIdScreen = () => (
  <SafeAreaView edges={['top', 'left', 'right']} className="flex-1 bg-background">
    <AuthPageHeader title="아이디 선택" />
    <SelectIdForm />
  </SafeAreaView>
)
SelectIdScreen.displayName = 'SelectIdScreen'

export default SelectIdScreen
