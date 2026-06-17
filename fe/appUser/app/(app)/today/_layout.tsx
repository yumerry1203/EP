import { Stack } from 'expo-router'

import { colors } from '@/shared/config/theme'
import { useAppTabBarHeight } from '@/shared/hooks/useAppTabBarHeight'
import { shouldHideAppTabBar } from '@/shared/lib/tabBarVisibility'

/**
 * 탭바가 `position:absolute` 로 떠 있으므로, 탭바가 유지되는 화면만 하단 패딩을 준다.
 * 패딩 필요 여부 = `shouldHideAppTabBar('today', …)` 의 정반대(교통·인원체크는 0).
 */
const HomeLayout = () => {
  const tabBarHeight = useAppTabBarHeight()
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
          paddingBottom: shouldHideAppTabBar('today', route.name) ? 0 : tabBarHeight,
        },
      })}
    />
  )
}
HomeLayout.displayName = 'HomeLayout'

export default HomeLayout
