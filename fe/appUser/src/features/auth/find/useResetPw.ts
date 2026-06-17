import { updateResetPassword } from '@repo/api/account'
import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'

import { getApiErrorMessage } from '@/shared/config/api'
import { haptic } from '@/shared/lib/haptic'
import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useToastStore } from '@/shared/stores/toastStore'

import type { ResetPwData } from '../types'

/**
 * 비밀번호 재설정 뮤테이션
 * api: POST /app/v1/account/updateResetPassword
 * 선행: insertSmsAuth(FP) → updateSmsAuthVerify(FIND_PW) → authKey + email 저장됨
 */
export const useResetPw = () => {
  return useMutation({
    mutationFn: async (data: ResetPwData) => {
      const { resetPwAuthKey, resetPwEmail } = useAuthFlowStore.getState()

      if (!resetPwAuthKey || !resetPwEmail) {
        useToastStore.getState().error(MSG.auth.resetPwAuthMissing)
        router.replace(toHref('/(auth)/find-pw'))
        throw new Error('MISSING_RESET_PW_AUTH_DATA')
      }

      await updateResetPassword(resetPwAuthKey, resetPwEmail, data.password, data.passwordConfirm)
      useAuthFlowStore.getState().clearResetPwData()
    },
    onSuccess: async () => {
      haptic.success()
      await useAlertStore
        .getState()
        .showAlert('비밀번호 변경이 완료되었습니다.\n다시 로그인해 주세요.')
      router.replace(toHref('/(auth)/login'))
    },
    meta: { silent: true },
    onError: (error) => {
      if (error instanceof Error && error.message === 'MISSING_RESET_PW_AUTH_DATA') return
      haptic.error()
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().error(message)
    },
  })
}
