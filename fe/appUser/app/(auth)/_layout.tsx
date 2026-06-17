import { Redirect,Stack } from 'expo-router'
import { ActivityIndicator,View } from 'react-native'

import { colors } from '@/shared/config/theme'
import { toHref } from '@/shared/lib/router'
import { useIsAuthenticated,useIsAuthLoading } from '@/shared/stores/authStore'
const AuthLayout = () => {
  const isAuthenticated = useIsAuthenticated()
  const isLoading = useIsAuthLoading()

  if (isLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    )
  }

  if (isAuthenticated) {
    return <Redirect href={toHref('/(app)/today')} />
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      {/*
       * login 은 (auth) 스택의 destination — 어떤 플로우로 도착했든
       * swipe back 으로 돌아갈 곳이 있어선 안 됨. iOS swipe gesture 차단.
       * (호출처에서는 router.navigate 로 스택을 정리하지만, 누군가 router.replace 로
       *  쓰는 케이스가 잠재하므로 defense-in-depth 차원에서 layout 에서도 차단)
       */}
      <Stack.Screen name="login" options={{ gestureEnabled: false }} />
      {/*
       * 약관 재동의 화면 — 동의 전 iOS 스와이프 백으로 이탈하지 못하게 차단.
       * (헤더 백버튼도 없음. Android 하드웨어 백·거부 UX 는 TermsReagreePage @todo 참고)
       */}
      <Stack.Screen name="terms-reagree" options={{ gestureEnabled: false }} />
      <Stack.Screen name="sign-up" />
      <Stack.Screen name="find-id" />
      <Stack.Screen name="find-pw" />
      <Stack.Screen name="reset-pw" />
      <Stack.Screen name="select-id" />
      <Stack.Screen name="select-org" />
      <Stack.Screen name="setting-pw" />
      <Stack.Screen name="invite-email" />
      <Stack.Screen name="invite/[clientNameEnglish]" options={{ headerShown: false }} />
      <Stack.Screen name="login-step" options={{ headerShown: false }} />
    </Stack>
  )
}
AuthLayout.displayName = 'AuthLayout'

export default AuthLayout
