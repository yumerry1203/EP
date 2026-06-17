import { updateRepresentativeDelegation } from '@repo/api/user-manage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateGroupQueries } from '@/features/company/group/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * 대표관리자 권한 위임 — confirm → API → invalidate → success alert
 */
export const useUpdateRepresentativeDelegation = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const mutation = useMutation({ mutationFn: updateRepresentativeDelegation })

  const handleDelegate = useCallback(
    async (userClientNo: number): Promise<boolean> => {
      const ok = await alert.confirm({
        description: MSG.group.delegateConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return false

      try {
        await mutation.mutateAsync({ userClientNo })
        await invalidateGroupQueries(queryClient)
        await alert.success(MSG.group.delegated)
        return true
      } catch {
        return false
      }
    },
    [alert, mutation, queryClient]
  )

  return { handleDelegate, isPending: mutation.isPending }
}
