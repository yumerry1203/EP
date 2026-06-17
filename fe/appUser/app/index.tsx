import { Redirect } from 'expo-router'
import { View } from 'react-native'

import { onboardingAnalytics } from '@/features/onboarding/onboarding.analytics'
import { OnboardingPage } from '@/features/onboarding/ui/OnboardingPage'
import { PermissionGuidePage } from '@/features/onboarding/ui/PermissionGuidePage'
import { useBootFlow } from '@/features/onboarding/useBootFlow'
import { BootScreen } from '@/shared/components/boot-screen'
import { toHref } from '@/shared/lib/router'
const Index = () => {
  const {
    isAuthenticated,
    isReady,
    isSplashDone,
    isBootStalled,
    firstLaunchStep,
    loadFirstLaunchFlow,
    handleLottieVisualReady,
    handleLottieAnimationFinish,
    handlePermissionGuideConfirm,
    handleOnboardingComplete,
  } = useBootFlow()

  // stall — 네이티브 스플래시 숨긴 뒤 에러/재시도 UI
  if (!isReady && isBootStalled) {
    return (
      <View className="flex-1 bg-background">
        <BootScreen
          message="초기화가 지연되고 있어요"
          description="네트워크 상태를 확인한 뒤 다시 시도해 주세요."
          showSpinner={false}
          actionLabel="다시 시도"
          onPressAction={() => void loadFirstLaunchFlow()}
        />
      </View>
    )
  }

  // 네이티브 스플래시 → 부트(정적 PNG → 로티), 다음 단계는 isReady && isSplashDone 일 때만
  if (!isBootStalled && !(isReady && isSplashDone)) {
    return (
      <View className="flex-1 bg-background">
        <BootScreen
          fullScreen
          onLottieVisualReady={handleLottieVisualReady}
          onLottieAnimationFinish={handleLottieAnimationFinish}
        />
      </View>
    )
  }

  // 인증 완료 → 투데이
  if (isAuthenticated) {
    return <Redirect href={toHref('/(app)/today')} />
  }

  // 권한 안내
  if (firstLaunchStep === 'permission') {
    return (
      <PermissionGuidePage
        onConfirm={() => {
          onboardingAnalytics.confirmPermissionGuide()
          void handlePermissionGuideConfirm()
        }}
      />
    )
  }

  // 온보딩
  if (firstLaunchStep === 'onboarding') {
    return <OnboardingPage onComplete={() => void handleOnboardingComplete()} />
  }

  // 온보딩 완료(시작하기) → 로그인
  return <Redirect href="/(auth)/login" />
}
Index.displayName = 'Index'

export default Index
