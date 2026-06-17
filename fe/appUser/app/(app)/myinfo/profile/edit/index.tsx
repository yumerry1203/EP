import { View } from 'react-native'

import { ProfileEditPage } from '@/features/myinfo/profile/ui/ProfileEditPage'
import { DetailHeader } from '@/shared/ui/detail-header'
const ProfileEditScreen = () => (
  <View className="flex-1 bg-background">
    <DetailHeader title="프로필 수정" />
    <ProfileEditPage />
  </View>
)
ProfileEditScreen.displayName = 'ProfileEditScreen'

export default ProfileEditScreen
