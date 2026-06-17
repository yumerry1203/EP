import type { LoginStepResponseV1 } from '@repo/api/auth'
import { isClientSelectStepData } from '@repo/api/auth'
import { router } from 'expo-router'

import { authStorage } from '@/core/storage'
import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { toClientSelectItem, useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useAuthStore } from '@/shared/stores/authStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * Gateway `clientType === web` (appUser에서 `ENV.APP_PLATFORM === 'web'`) 일 때 로그인·조직 선택 응답 처리.
 * webAdmin과 동일하게 temp/access 분기만 — Step 3~5 전용 UI 없음, `deviceId` 미전송.
 */
export const applyWebClientLoginResult = async (result: LoginStepResponseV1): Promise<void> => {
  const setClientSelect = useAuthFlowStore.getState().setClientSelect
  const clearClientSelect = useAuthFlowStore.getState().clearClientSelect
  const setAuthenticated = useAuthStore.getState().setAuthenticated

  if (result.tempToken && isClientSelectStepData(result.stepData)) {
    await authStorage.setToken(result.tempToken)
    const clientList = result.stepData.clientList ?? []
    setClientSelect(result.tempToken, clientList.map(toClientSelectItem))
    router.replace(toHref('/(auth)/select-org'))
    return
  }

  if (result.accessToken) {
    await authStorage.setToken(result.accessToken)
    if (result.refreshToken) await authStorage.setRefreshToken(result.refreshToken)
    clearClientSelect()
    setAuthenticated(true)
    useToastStore.getState().success(MSG.auth.loggedIn)
    router.replace(toHref('/(app)/today'))
  }
}
