import { router, Stack } from 'expo-router'
import { useCallback, useEffect } from 'react'
import { BackHandler } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'

import { SettingPwPage } from '@/features/auth/signup/ui/SettingPwPage'
import { useSignupStore } from '@/features/auth/signupStore'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'
import { useAlertStore } from '@/shared/stores/alertStore'

/**
 * 비밀번호 설정 화면 (회원가입 마지막 단계).
 *
 * 뒤로가기 흐름 (기획 Figma 6407:7749):
 * - 헤더 ← 버튼 / Android 하드웨어 백 / iOS swipe back 모두 차단
 * - confirm 다이얼로그 → "예" 선택 시 회원가입 데이터 clear + 스택의 sign-up·setting-pw 를 함께 pop
 *   → 기존 invite-email 화면으로 복귀(아래 login 노출 유지)
 */
const SettingPwScreen = () => {
  const handleBack = useCallback(async () => {
    const ok = await useAlertStore.getState().showConfirm({
      title: '이전 단계로 돌아갈까요?',
      description: '이전 단계로 돌아가면\n지금까지 진행한 인증을 다시 해야해요.',
      cancelText: '아니요',
      confirmText: '예',
    })
    if (!ok) return
    useSignupStore.getState().clearInviteData()
    router.dismiss(2)
  }, [])

  // Android 하드웨어 백 버튼도 동일 모달 처리
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      void handleBack()
      return true
    })
    return () => sub.remove()
  }, [handleBack])

  return (
    <>
      {/* iOS swipe back 제스처 차단 → 모달 우회 방지 */}
      <Stack.Screen options={{ gestureEnabled: false }} />
      <SafeAreaView className="flex-1 bg-background">
        <AuthPageHeader title="비밀번호 설정" onBackPress={handleBack} />
        <SettingPwPage />
      </SafeAreaView>
    </>
  )
}
SettingPwScreen.displayName = 'SettingPwScreen'

export default SettingPwScreen
