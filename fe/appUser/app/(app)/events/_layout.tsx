import { Stack } from 'expo-router'

import { colors } from '@/shared/config/theme'
import { useAppTabBarHeight } from '@/shared/hooks/useAppTabBarHeight'
import { shouldHideAppTabBar } from '@/shared/lib/tabBarVisibility'

/**
 * 탭바가 `position:absolute` 로 떠 있으므로(`getAppTabBarStyle`), 탭바가 *유지되는*
 * 화면은 콘텐츠가 탭바 뒤로 깔리지 않게 하단 패딩을 준다. 패딩 필요 여부 =
 * `shouldHideAppTabBar` 의 정반대(탭바 숨김 화면은 full height = paddingBottom 0).
 */
const EventsLayout = () => {
  const tabBarHeight = useAppTabBarHeight()
  return (
    <Stack
      screenOptions={({ route }) => ({
        headerShown: false,
        contentStyle: {
          backgroundColor: colors.background,
          paddingBottom: shouldHideAppTabBar('events', route.name) ? 0 : tabBarHeight,
        },
      })}
    />
  )
}
EventsLayout.displayName = 'EventsLayout'

export default EventsLayout
