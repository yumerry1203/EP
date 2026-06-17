import { updateCancelLeave, updateProcessLeave } from '@repo/api/member'
import { updateCancelInvite, updateReinviteUser } from '@repo/api/user-manage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateGroupQueries } from '@/features/company/group/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

export const useMemberRowActions = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const processLeaveMutation = useMutation({ mutationFn: updateProcessLeave })
  const cancelLeaveMutation = useMutation({ mutationFn: updateCancelLeave })
  const reinviteMutation = useMutation({ mutationFn: updateReinviteUser })
  const cancelInviteMutation = useMutation({ mutationFn: updateCancelInvite })

  const { mutateAsync: processLeaveAsync } = processLeaveMutation
  const { mutateAsync: cancelLeaveAsync } = cancelLeaveMutation
  const { mutateAsync: reinviteAsync } = reinviteMutation
  const { mutateAsync: cancelInviteAsync } = cancelInviteMutation

  const invalidateGroupCaches = useCallback(() => {
    void invalidateGroupQueries(queryClient)
  }, [queryClient])

  const handleProcessLeave = useCallback(
    async (userClientNo: number) => {
      const ok = await alert.confirm({
        description: MSG.group.processLeaveConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      await processLeaveAsync(userClientNo)
      invalidateGroupCaches()
      await alert.success(MSG.group.leaveProcessed)
    },
    [alert, processLeaveAsync, invalidateGroupCaches]
  )

  const handleCancelLeave = useCallback(
    async (userClientNo: number) => {
      const ok = await alert.confirm({
        description: MSG.group.cancelLeaveConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      await cancelLeaveAsync(userClientNo)
      invalidateGroupCaches()
      await alert.success(MSG.group.leaveCanceled)
    },
    [alert, cancelLeaveAsync, invalidateGroupCaches]
  )

  const handleReinvite = useCallback(
    async (userClientNo: number) => {
      const ok = await alert.confirm({
        description: MSG.group.reinviteConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      await reinviteAsync({ userClientNo })
      invalidateGroupCaches()
      await alert.success(MSG.group.reinvited)
    },
    [alert, reinviteAsync, invalidateGroupCaches]
  )

  const handleCancelInvite = useCallback(
    async (userClientNo: number) => {
      const ok = await alert.confirm({
        description: MSG.group.cancelInviteConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      await cancelInviteAsync({ userClientNo })
      invalidateGroupCaches()
      await alert.success(MSG.group.inviteCanceled)
    },
    [alert, cancelInviteAsync, invalidateGroupCaches]
  )

  const isPending =
    processLeaveMutation.isPending ||
    cancelLeaveMutation.isPending ||
    reinviteMutation.isPending ||
    cancelInviteMutation.isPending

  return {
    handleProcessLeave,
    handleCancelLeave,
    handleReinvite,
    handleCancelInvite,
    isPending,
  }
}
