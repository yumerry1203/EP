import { Stack } from 'expo-router'

import { colors } from '@/shared/config/theme'
import { useAppTabBarHeight } from '@/shared/hooks/useAppTabBarHeight'
import { shouldHideAppTabBar } from '@/shared/lib/tabBarVisibility'

/**
 * 탭바가 `position:absolute` 로 떠 있으므로, 탭바가 유지되는 화면만 하단 패딩을 준다.
 * myinfo 는 index 만 탭바 표시(패딩), 나머지 서브 화면은 탭바 숨김 → full height(0).
 */
const MyInfoLayout = () => {
  const tabBarHeight = useAppTabBarHeight()
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
          paddingBottom: shouldHideAppTabBar('myinfo', route.name) ? 0 : tabBarHeight,
        },
      })}
    />
  )
}
MyInfoLayout.displayName = 'MyInfoLayout'

export default MyInfoLayout
