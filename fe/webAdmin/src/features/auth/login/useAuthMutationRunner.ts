import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'
import { useCallback } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { useAlert } from '@/shared/hooks/useAlert'

export const useAuthMutationRunner = () => {
  const { alert } = useAlert()

  const handleDeviceConflict = useCallback(
    async (error: unknown): Promise<boolean> => {
      const { code, message } = parseApiError(error, '')
      if (code !== BIZ_ERROR_CODES.DEVICE_CONFLICT) return false
      // DEVICE_CONFLICT(31017)은 app 단일기기 정책 — web(clientType=web)은 통상 미수신(방어 분기).
      // 표시 시 서버 message 그대로(FE 폴백 없음). web 은 강제로그인 UX 없이 clearAuth → 재로그인.
      if (message) await alert.error(message)
      useAuthStore.getState().clearAuth()
      return true
    },
    [alert]
  )

  return { handleDeviceConflict }
}
