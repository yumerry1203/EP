import { updateResetPassword as resetPasswordApi } from '@repo/api/account'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
import { type ResetPwFormData } from '@/shared/lib/validation/auth'
import { MSG } from '@/shared/messages/ko'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'

/**
 * 비밀번호 재설정 Hook (에러/성공 메시지 훅에서 처리)
 * COMPONENT-GUIDE: 제출·에러는 model 훅, UI는 resetPassword(data)만 호출
 */
export const useResetPassword = (onSuccess?: () => void) => {
  const { alert } = useAlert()
  const resetPwEmail = useAccountRecoveryStore((s) => s.resetPwEmail)
  const resetPwAuthKey = useAccountRecoveryStore((s) => s.resetPwAuthKey)
  const clear = useAccountRecoveryStore((s) => s.clear)

  const mutation = useMutation({
    mutationFn: (data: ResetPwFormData) => {
      // 타입 내로잉용 폴백 — 런타임에선 아래 resetPassword 핸들러의 early-return 이 먼저 차단한다(메시지 동일 유지).
      if (!resetPwAuthKey || !resetPwEmail) {
        return Promise.reject(new Error(MSG.account.authExpired))
      }
      return resetPasswordApi(resetPwAuthKey, resetPwEmail, data.newPassword, data.confirmPassword)
    },
  })

  const resetPassword = useCallback(
    async (data: ResetPwFormData) => {
      if (resetPwEmail == null || resetPwAuthKey == null) {
        await alert.error(MSG.account.authExpired)
        return
      }
      try {
        await mutation.mutateAsync(data)
        clear()
        await alert.success(MSG.account.passwordReset)
        onSuccess?.()
      } catch {
        // 에러 alert: MutationCache.onError 전역 핸들러
      }
    },
    [resetPwEmail, resetPwAuthKey, mutation, clear, alert, onSuccess]
  )

  return { resetPassword, isPending: mutation.isPending }
}
