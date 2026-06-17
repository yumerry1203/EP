import { getInviteInfo as getInviteInfoApi, type InviteInfoResponse } from '@repo/api/invite'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'

import { resolveInviteGuestFlowError } from '../inviteApiError'

/**
 * 초대 정보 조회 Hook (POST /invite/getInviteInfo)
 * COMPONENT-GUIDE: useMutation + try/catch wrapper. invite 분기는 inviteApiError SSOT.
 */
export const useGetInviteInfo = () => {
  const { alert } = useAlert()
  const navigate = useNavigate()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: ({
      clientNameEnglish,
      inviteEmail,
    }: {
      clientNameEnglish: string
      inviteEmail: string
    }) => getInviteInfoApi(clientNameEnglish, inviteEmail),
  })
  const { mutateAsync } = mutation

  const getInfo = useCallback(
    async (clientNameEnglish: string, inviteEmail: string): Promise<InviteInfoResponse | null> => {
      try {
        return await mutateAsync({ clientNameEnglish, inviteEmail })
      } catch (err: unknown) {
        const action = resolveInviteGuestFlowError(err)
        if (action.kind === 'redirect-login') {
          await alert.error(action.message)
          navigate({ to: '/' })
          return null
        }
        if (action.kind === 'alert') {
          await alert.error(action.message)
        }
        return null
      }
    },
    [mutateAsync, alert, navigate]
  )

  return { getInfo, ...mutation }
}
