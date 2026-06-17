import { router } from 'expo-router'
import { SafeAreaView } from 'react-native-safe-area-context'

import { authStorage } from '@/core/storage'
import { SelectOrgPage } from '@/features/auth/select-org/ui/SelectOrgPage'
import { AuthPageHeader } from '@/features/auth/ui/AuthPageHeader'
import { toHref } from '@/shared/lib/router'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useAuthStore } from '@/shared/stores/authStore'

const SelectOrgScreen = () => {
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const handleBackPress = async () => {
    const shouldExit = await showConfirm({
      title: '조직 선택을\n그만두면 로그아웃 됩니다.',
      description: '로그아웃하고 로그인 화면으로\n이동하시겠습니까?',
      confirmText: '예',
      cancelText: '아니오',
    })

    if (!shouldExit) return
    await authStorage.clearAll()
    useAuthFlowStore.getState().clearClientSelect()
    useAuthStore.getState().reset()

    router.replace(toHref('/(auth)/login'))
  }

  return (
    <SafeAreaView className="flex-1 bg-background">
      <AuthPageHeader title="조직 선택" onBackPress={handleBackPress} />
      <SelectOrgPage />
    </SafeAreaView>
  )
}
SelectOrgScreen.displayName = 'SelectOrgScreen'

export default SelectOrgScreen
