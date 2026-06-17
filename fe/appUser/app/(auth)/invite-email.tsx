import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { InviteEmailForm } from '@/features/auth/invite/ui/InviteEmailForm'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'

const InviteEmailScreen = () => {
  const { top } = useSafeAreaInsets()
  return (
    <View className="flex-1 bg-background" style={{ paddingTop: top }}>
      <AuthPageHeader title="초대 이메일 인증" />
      <InviteEmailForm />
    </View>
  )
}
InviteEmailScreen.displayName = 'InviteEmailScreen'

export default InviteEmailScreen
