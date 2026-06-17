import IconAlarmOff from '@assets/images/icons/icon_alarm_off.svg'
import IconAlarmOn from '@assets/images/icons/icon_alarm_on.svg'
import IconEventOff from '@assets/images/icons/icon_event_off.svg'
import IconEventOn from '@assets/images/icons/icon_event_on.svg'
import IconHumanOff from '@assets/images/icons/icon_human_off.svg'
import IconHumanOn from '@assets/images/icons/icon_human_on.svg'
import IconTodayOff from '@assets/images/icons/icon_today_off.svg'
import IconTodayOn from '@assets/images/icons/icon_today_on.svg'
import { Label, PlatformPressable } from '@react-navigation/elements'
import { getFocusedRouteNameFromRoute } from '@react-navigation/native'
import { typography } from '@repo/design-token/tokens'
import { Redirect, router, Tabs } from 'expo-router'
import React from 'react'
import type { ViewStyle } from 'react-native'
import { ActivityIndicator, View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'
import type { SvgProps } from 'react-native-svg'

import { useHeartbeat } from '@/features/auth/useHeartbeat'
import { ErrorBoundary } from '@/shared/components/error-boundary'
import { APP_TAB_BAR_HEIGHT, colors, getAppTabBarStyle } from '@/shared/config/theme'
import { toHref } from '@/shared/lib/router'
import { shouldHideAppTabBar } from '@/shared/lib/tabBarVisibility'
import { CommonCodeProvider } from '@/shared/providers/CommonCodeProvider'
import { useIsAuthenticated, useIsAuthLoading } from '@/shared/stores/authStore'
const TAB_ICON_SIZE = 24
const TAB_ICON_INACTIVE_COLOR = colors.gray1

/** TabBarIcon의 active/inactive opacity 레이어를 우회. 알림→자세히보기 2회 클릭 시 opacity:0 버그 회피 */
const createTabBarButton = (
  IconOn: React.ComponentType<SvgProps>,
  IconOff: React.ComponentType<SvgProps>,
  label: string
) => {
  const TabBarButton = (props: { children?: React.ReactNode; 'aria-selected'?: boolean; [key: string]: unknown }) => {
    const focused = Boolean(props['aria-selected'])
    const Icon = focused ? IconOn : IconOff
    const tintColor = focused ? colors.gray4 : colors.gray1
    return (
      <PlatformPressable {...props}>
        <Icon
          width={TAB_ICON_SIZE}
          height={TAB_ICON_SIZE}
          {...(!focused ? { color: TAB_ICON_INACTIVE_COLOR } : {})}
        />
        <Label tintColor={tintColor} style={tabBarLabelStyle}>
          {label}
        </Label>
      </PlatformPressable>
    )
  }
  TabBarButton.displayName = `TabBarButton(${label})`
  return TabBarButton
}

const tabBarLabelStyle = { fontSize: typography['m-10'].fontSize }

// 탭 버튼은 정적이므로 모듈 레벨에서 1회 생성한다. (options 가 함수형이라 매 렌더 재생성 방지)
const EventsTabButton = createTabBarButton(IconEventOn, IconEventOff, '행사')
const TodayTabButton = createTabBarButton(IconTodayOn, IconTodayOff, 'TODAY')
const NotiTabButton = createTabBarButton(IconAlarmOn, IconAlarmOff, '알림')
const MyInfoTabButton = createTabBarButton(IconHumanOn, IconHumanOff, '내정보')

/** 스택 서브 화면(인원 체크·교통·조직 변경 등)에서 탭바를 선언적으로 숨긴다 — shouldHideAppTabBar 참고 */
const TAB_BAR_HIDDEN_STYLE: ViewStyle = { display: 'none' }

/** 탭 아이콘 탭 시 해당 탭 스택을 루트(첫 화면)까지 접기 — 다른 탭에서 푸시된 상세가 남아 있는 경우 */
const dismissToTabRoot =
  (href: `/(app)/${string}`) =>
  () => {
    router.dismissTo(toHref(href))
  }

const AppLayout = () => {
  const isAuthenticated = useIsAuthenticated()
  const isLoading = useIsAuthLoading()
  const insets = useSafeAreaInsets()
  useHeartbeat()

  // iOS·Android 공통: safeArea bottom(홈 인디케이터/시스템 네비)만큼 padding 추가
  // 탭 아이콘·레이블 영역은 TAB_BAR_HEIGHT(64px) 고정, 그 아래 safe area 공간 확보
  const tabBarPaddingBottom = insets.bottom
  const defaultTabBarStyle = getAppTabBarStyle(
    APP_TAB_BAR_HEIGHT + tabBarPaddingBottom,
    tabBarPaddingBottom,
  )

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (!isAuthenticated) {
    return <Redirect href="/(auth)/login" />
  }

  return (
    <ErrorBoundary>
      <CommonCodeProvider>
        <Tabs
          screenOptions={{
            headerShown: false,
            lazy: true,
            tabBarActiveTintColor: colors.primary,
            tabBarInactiveTintColor: colors.gray4,
            tabBarStyle: defaultTabBarStyle,
            tabBarLabelStyle,
          }}
        >
          {/* app 탭 순서: 행사 / TODAY / 알림 / 내정보 */}
          {/* options 를 함수형으로 두어, 포커스된 (중첩) 라우트에 따라 tabBarStyle 을
              전환 *전*(네비게이션 상태 변경 시점)에 선언적으로 숨긴다 — 하단 점프 방지 */}
          <Tabs.Screen
            name="events"
            listeners={{ tabPress: dismissToTabRoot('/(app)/events') }}
            options={({ route }) => ({
              title: '행사',
              tabBarLabel: '행사',
              tabBarButton: EventsTabButton,
              tabBarStyle: shouldHideAppTabBar('events', getFocusedRouteNameFromRoute(route))
                ? TAB_BAR_HIDDEN_STYLE
                : defaultTabBarStyle,
            })}
          />
          <Tabs.Screen
            name="today"
            listeners={{ tabPress: dismissToTabRoot('/(app)/today') }}
            options={({ route }) => ({
              title: 'TODAY',
              tabBarLabel: 'TODAY',
              tabBarButton: TodayTabButton,
              tabBarStyle: shouldHideAppTabBar('today', getFocusedRouteNameFromRoute(route))
                ? TAB_BAR_HIDDEN_STYLE
                : defaultTabBarStyle,
            })}
          />
          <Tabs.Screen
            name="noti"
            listeners={{ tabPress: dismissToTabRoot('/(app)/noti') }}
            options={{
              title: '알림',
              tabBarLabel: '알림',
              tabBarButton: NotiTabButton,
            }}
          />
          <Tabs.Screen
            name="myinfo"
            listeners={{ tabPress: dismissToTabRoot('/(app)/myinfo') }}
            options={({ route }) => ({
              title: '내정보',
              tabBarLabel: '내정보',
              tabBarButton: MyInfoTabButton,
              tabBarStyle: shouldHideAppTabBar('myinfo', getFocusedRouteNameFromRoute(route))
                ? TAB_BAR_HIDDEN_STYLE
                : defaultTabBarStyle,
            })}
          />
        </Tabs>
      </CommonCodeProvider>
    </ErrorBoundary>
  )
}
AppLayout.displayName = 'AppLayout'

export default AppLayout
