import { ProfilePage } from '@/features/myinfo/profile/ui/ProfilePage'
import { DetailHeader } from '@/shared/ui/detail-header'

const ProfileScreen = () => {
  return (
    <>
      <DetailHeader title="프로필" />
      <ProfilePage />
    </>
  )
}
ProfileScreen.displayName = 'ProfileScreen'

export default ProfileScreen
