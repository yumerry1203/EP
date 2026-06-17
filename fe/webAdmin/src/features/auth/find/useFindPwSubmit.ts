import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
import type { FindPwFormData } from '@/shared/lib/validation/auth'
import { MSG } from '@/shared/messages/ko'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'

interface UseFindPwSubmitOptions {
  mobileVerified: boolean
  authKey: string | null | undefined
}

export const useFindPwSubmit = ({ mobileVerified, authKey }: UseFindPwSubmitOptions) => {
  const { alert } = useAlert()
  const navigate = useNavigate()
  const setResetPwContext = useAccountRecoveryStore((s) => s.setResetPwContext)

  const handleSubmit = useCallback(
    async (data: FindPwFormData) => {
      if (!mobileVerified) {
        await alert.error(MSG.auth.mobileAuthRequired)
        return
      }
      if (!authKey) {
        await alert.error(MSG.auth.authKeyMissing)
        return
      }
      setResetPwContext(data.email.trim(), authKey)
      void navigate({ to: '/auth/reset-pw' })
    },
    [mobileVerified, authKey, alert, setResetPwContext, navigate]
  )

  return { handleSubmit }
}
