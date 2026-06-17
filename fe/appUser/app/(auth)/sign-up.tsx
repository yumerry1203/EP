import { router } from 'expo-router'
import { useCallback } from 'react'
import { SafeAreaView } from 'react-native-safe-area-context'

import { SignUpPage } from '@/features/auth/signup/ui/SignUpPage'
import { useSignupStore } from '@/features/auth/signupStore'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'
import { useAlertStore } from '@/shared/stores/alertStore'

const SignUpScreen = () => {
  const handleBack = useCallback(async () => {
    const ok = await useAlertStore.getState().showConfirm({
      title: '이전 단계로 돌아갈까요?',
      description: '이전 단계로 돌아가면\n지금까지 진행한 인증을 다시 해야해요.',
      cancelText: '아니요',
      confirmText: '예',
    })
    if (!ok) return
    useSignupStore.getState().clearInviteData()
    router.dismiss(1)
  }, [])

  return (
    <SafeAreaView className="flex-1 bg-background">
      <AuthPageHeader title="회원가입" onBackPress={handleBack} />
      <SignUpPage />
    </SafeAreaView>
  )
}
SignUpScreen.displayName = 'SignUpScreen'

export default SignUpScreen
