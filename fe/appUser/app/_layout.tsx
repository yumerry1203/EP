import '../global.css'
import '../src/shared/api/setup'
import '@/features/notification/fcm-background'

import { BottomSheetModalProvider } from '@gorhom/bottom-sheet'
import { DefaultTheme, ThemeProvider } from '@react-navigation/native'
import { QueryClientProvider } from '@tanstack/react-query'
import { Stack } from 'expo-router'
import * as SplashScreen from 'expo-splash-screen'
import { StatusBar } from 'expo-status-bar'
import * as Updates from 'expo-updates'
import { useEffect, useRef } from 'react'
import { Alert } from 'react-native'
import { GestureHandlerRootView } from 'react-native-gesture-handler'
import { KeyboardProvider } from 'react-native-keyboard-controller'

import { useColdStartAutoLogin } from '@/features/auth/login/useColdStartAutoLogin'
import { useFcmMessages } from '@/features/notification/useFcmMessages'
import { useFcmNavigation } from '@/features/notification/useFcmNavigation'
import { useFcmToken } from '@/features/notification/useFcmToken'
import { queryClient } from '@/shared/api/queryClient'
import { AlertProvider } from '@/shared/components/alert-provider'
import { ErrorBoundary } from '@/shared/components/error-boundary'
import { NumericKeyboardAccessory } from '@/shared/components/numeric-keyboard-accessory'
import { SystemErrorPage } from '@/shared/components/system-error-page'
import { ToastProvider } from '@/shared/components/toast-provider'
import { colors } from '@/shared/config/theme'
import { useAuthStore } from '@/shared/stores/authStore'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'

SplashScreen.preventAutoHideAsync()
SplashScreen.setOptions({ duration: 0, fade: false })

/**
 * 네비게이션 테마 — RN DefaultTheme 의 배경색은 회색(rgb(242,242,242))이라,
 * 흰색 화면 콘텐츠와 달라 전환 시 탭바 영역에 회색 띠가 잠깐 노출된다.
 * 씬·카드 배경을 디자인 토큰 배경(흰색)으로 통일해 회색 노출을 없앤다.
 */
const navigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: colors.background },
}

/** OTA 업데이트 확인 — 앱 시작 시 새 업데이트가 있으면 다운로드 후 재시작 안내 */
const useOtaUpdates = () => {
  useEffect(() => {
    if (__DEV__) return
    const checkUpdate = async () => {
      try {
        const { isAvailable } = await Updates.checkForUpdateAsync()
        if (!isAvailable) return
        await Updates.fetchUpdateAsync()
        Alert.alert('업데이트 안내', '새로운 버전이 준비되었습니다. 앱을 재시작합니다.', [
          { text: '확인', onPress: () => Updates.reloadAsync() },
        ])
      } catch {
        // silent — 업데이트 실패는 무시
      }
    }
    void checkUpdate()
  }, [])
}

const useHideSystemErrorOnAuthReset = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const hideSystemError = useSystemErrorStore((s) => s.hide)
  const previousIsAuthenticated = useRef(isAuthenticated)

  useEffect(() => {
    const wasAuthenticated = previousIsAuthenticated.current
    if (wasAuthenticated && !isAuthenticated) {
      hideSystemError()
    }
    previousIsAuthenticated.current = isAuthenticated
  }, [hideSystemError, isAuthenticated])
}

const RootLayoutContent = () => {
  useColdStartAutoLogin()
  useHideSystemErrorOnAuthReset()
  useOtaUpdates()
  useFcmToken()
  useFcmMessages()
  useFcmNavigation()

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="index" />
        <Stack.Screen name="landing" />
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(app)" />
      </Stack>
      <StatusBar style="auto" />
      {/* Stack 외부에서 절대 위치로 렌더링 — 모달/토스트는 모든 화면 위에 표시 */}
      <ToastProvider />
      <AlertProvider />
      {/* 시스템 에러(NETWORK / 5xx) 풀스크린 오버레이 — store type 이 set 되면 표시. 모든 라우트 위에 위치 */}
      <SystemErrorPage />
      {/* iOS 숫자/전화 키패드 위 커스텀 "완료" 툴바 — inputAccessoryViewID 로 참조 */}
      <NumericKeyboardAccessory />
    </ThemeProvider>
  )
}
RootLayoutContent.displayName = 'RootLayoutContent'

const RootLayout = () => (
  <GestureHandlerRootView style={{ flex: 1 }}>
    <ErrorBoundary>
      <KeyboardProvider preserveEdgeToEdge>
        <QueryClientProvider client={queryClient}>
          <BottomSheetModalProvider>
            <RootLayoutContent />
          </BottomSheetModalProvider>
        </QueryClientProvider>
      </KeyboardProvider>
    </ErrorBoundary>
  </GestureHandlerRootView>
)
RootLayout.displayName = 'RootLayout'

export default RootLayout
