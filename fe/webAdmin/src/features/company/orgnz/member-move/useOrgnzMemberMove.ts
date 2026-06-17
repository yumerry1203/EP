import { updateMoveMembers } from '@repo/api/orgnz'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Dispatch, type SetStateAction, useCallback } from 'react'

import { GROUP_LIST_QUERY_KEY } from '@/entities/company/group/useGroupList'
import { invalidateOrgnzQueries } from '@/features/company/orgnz/queryKeys'
import { type TreeDataItem } from '@/shared/components/tree-list'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import type { OrgnzModalType } from '../types'

interface UseOrgnzMemberMoveParams {
  selectedOrgnz: TreeDataItem | undefined
  selectedMoveOrgnz: TreeDataItem | undefined
  setOpenModal: Dispatch<SetStateAction<OrgnzModalType | null>>
  setSelectedMoveOrgnz: Dispatch<SetStateAction<TreeDataItem | undefined>>
}

export const useOrgnzMemberMove = ({
  selectedOrgnz,
  selectedMoveOrgnz,
  setOpenModal,
  setSelectedMoveOrgnz,
}: UseOrgnzMemberMoveParams) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const moveMutation = useMutation({
    mutationFn: (params: { userClientNoList: number[]; targetOrgnzNo: number }) =>
      updateMoveMembers(params),
  })

  const handleMoveConfirm = useCallback(
    async (selectedMemberIds: string[]) => {
      if (!selectedOrgnz || !selectedMoveOrgnz || selectedMemberIds.length === 0) return
      const ok = await alert.confirm({
        title: '',
        description: MSG.orgnz.moveConfirm,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return
      const toOrgnzNo = Number(selectedMoveOrgnz.id)
      const currentOrgnzNo = Number(selectedOrgnz.id)
      if (currentOrgnzNo === toOrgnzNo) {
        await alert.error(MSG.orgnz.moveSameOrgnz)
        return
      }
      try {
        await moveMutation.mutateAsync({
          userClientNoList: selectedMemberIds.map(Number),
          targetOrgnzNo: toOrgnzNo,
        })
        await alert.success(MSG.orgnz.moved)
        setOpenModal(null)
        setSelectedMoveOrgnz(undefined)
        await invalidateOrgnzQueries(queryClient)
        await queryClient.invalidateQueries({
          queryKey: GROUP_LIST_QUERY_KEY,
          refetchType: 'all',
        })
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [
      selectedOrgnz,
      selectedMoveOrgnz,
      alert,
      moveMutation,
      queryClient,
      setOpenModal,
      setSelectedMoveOrgnz,
    ]
  )

  const handleMoveCancel = useCallback(() => {
    setOpenModal(null)
    setSelectedMoveOrgnz(undefined)
  }, [setOpenModal, setSelectedMoveOrgnz])

  return { handleMoveConfirm, handleMoveCancel, isMoving: moveMutation.isPending }
}
