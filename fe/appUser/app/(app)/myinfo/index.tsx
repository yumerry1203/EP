import IconSetting from '@assets/images/icons/icon_setting.svg'
import { useRouter } from 'expo-router'
import { Pressable } from 'react-native'

import { MyInfoPage } from '@/features/myinfo/ui/MyInfoPage'
import { toHref } from '@/shared/lib/router'
import { TabHeader } from '@/shared/ui/tab-header'
const MyInfoScreen = () => {
  const router = useRouter()

  const handleSettingsClick = () => {
    router.push(toHref('/(app)/myinfo/settings'))
  }

  return (
    <>
      <TabHeader
        title="내정보"
        rightAction={
          <Pressable
            onPress={handleSettingsClick}
            accessibilityLabel="설정"
            accessibilityRole="button"
            hitSlop={12}
          >
            <IconSetting width={24} height={24} />
          </Pressable>
        }
      />
      <MyInfoPage />
    </>
  )
}

MyInfoScreen.displayName = 'MyInfoScreen'

export default MyInfoScreen
