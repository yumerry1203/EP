import { updateStateOrgnz } from '@repo/api/orgnz'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Dispatch, type SetStateAction, useCallback } from 'react'

import { invalidateOrgnzQueries } from '@/features/company/orgnz/queryKeys'
import { type TreeDataItem } from '@/shared/components/tree-list'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

interface UseOrgnzDeleteParams {
  selectedOrgnz: TreeDataItem | undefined
  setSelectedOrgnz: Dispatch<SetStateAction<TreeDataItem | undefined>>
}

export const useOrgnzDelete = ({ selectedOrgnz, setSelectedOrgnz }: UseOrgnzDeleteParams) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const deleteMutation = useMutation({
    mutationFn: (orgnzNo: number) => updateStateOrgnz(orgnzNo),
  })

  const handleDelete = useCallback(
    async (memberCount: number = 0) => {
      if (!selectedOrgnz) return
      const ok = await alert.confirm({
        title: '',
        description: MSG.orgnz.deleteConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      if (memberCount > 0) {
        await alert.error(MSG.orgnz.deleteBlockedHasMembers)
        return
      }
      try {
        await deleteMutation.mutateAsync(Number(selectedOrgnz.id))
        await alert.success(MSG.orgnz.deleted)
        setSelectedOrgnz(undefined)
        await invalidateOrgnzQueries(queryClient)
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [selectedOrgnz, alert, deleteMutation, queryClient, setSelectedOrgnz]
  )

  return { handleDelete, isDeleting: deleteMutation.isPending }
}
