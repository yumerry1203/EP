import { getApiErrorMessage } from '@repo/api'
import { getSwitchClient } from '@repo/api/auth'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import type { SelectClientRequest } from '@/entities/auth/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { armWebSingleSessionGracePeriod } from '@/shared/lib/auth/singleSessionGrace'
import { withSwitchClientLock } from '@/shared/lib/auth/withLock'

import { applySwitchClientSuccess } from './applyAuthSession'
import { useAuthMutationRunner } from './useAuthMutationRunner'

/** api: switchClient — 헤더 조직 전환용 (ACCESS_TOKEN, 이미 로그인된 상태) */
export const useSwitchClient = () => {
  const navigate = useNavigate()
  const { alert } = useAlert()
  const { handleDeviceConflict } = useAuthMutationRunner()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: SelectClientRequest) => getSwitchClient(data.clientNo),
  })
  const { mutateAsync } = mutation

  const handleSwitchClient = useCallback(
    async (data: SelectClientRequest) => {
      try {
        // mutateAsync로 isPending 상태 추적 + API~applySwitchClientSuccess 전체를
        // withSwitchClientLock으로 직렬화하여 다탭 레이스 방지
        await withSwitchClientLock(async () => {
          const response = await mutateAsync(data)
          armWebSingleSessionGracePeriod()
          await applySwitchClientSuccess(response, navigate)
        })
      } catch (error) {
        if (await handleDeviceConflict(error)) return
        const message = getApiErrorMessage(error, '')
        if (message) await alert.error(message)
      }
    },
    [mutateAsync, navigate, alert, handleDeviceConflict]
  )

  return { ...mutation, handleSwitchClient }
}
