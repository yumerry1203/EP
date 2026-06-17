import { updateOrgnzName } from '@repo/api/orgnz'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { type Dispatch, type SetStateAction, useCallback, useState } from 'react'

import { invalidateOrgnzQueries } from '@/features/company/orgnz/queryKeys'
import { type TreeDataItem } from '@/shared/components/tree-list'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import type { OrgnzModalType } from '../types'

interface UseOrgnzNameEditParams {
  selectedOrgnz: TreeDataItem | undefined
  setOpenModal: Dispatch<SetStateAction<OrgnzModalType | null>>
}

export const useOrgnzNameEdit = ({ selectedOrgnz, setOpenModal }: UseOrgnzNameEditParams) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const [editOrgnzName, setEditOrgnzName] = useState('')
  const [editOriginalOrgnzName, setEditOriginalOrgnzName] = useState('')

  const editMutation = useMutation({
    mutationFn: ({ orgnzNo, orgnzName }: { orgnzNo: number; orgnzName: string }) =>
      updateOrgnzName({ orgnzNo, orgnzName }),
  })

  const handleEditOpen = useCallback(
    (currentOrgnzName: string) => {
      const name = currentOrgnzName.trim() ? currentOrgnzName : (selectedOrgnz?.name ?? '')
      setEditOrgnzName(name)
      setEditOriginalOrgnzName(name)
      setOpenModal('edit')
    },
    [selectedOrgnz, setOpenModal]
  )

  const handleEditClose = useCallback(async (): Promise<boolean | void> => {
    const changed = editOrgnzName.trim() !== editOriginalOrgnzName.trim()
    if (!changed) {
      setOpenModal(null)
      return
    }
    const ok = await alert.confirm({
      title: '',
      description: MSG.orgnz.nameEditDiscardConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    // Popup.dismiss 계약: false 반환 시 닫기 억제 → onOpenChange 재호출(중복 confirm) 방지
    if (!ok) return false
    setOpenModal(null)
  }, [editOrgnzName, editOriginalOrgnzName, alert, setOpenModal])

  const handleEditConfirm = useCallback(async () => {
    if (!selectedOrgnz) return
    const orgnzNo = Number(selectedOrgnz.id)
    const orgnzName = editOrgnzName.trim()
    if (!orgnzName || orgnzName.length > 30) return
    try {
      await editMutation.mutateAsync({ orgnzNo, orgnzName })
      await alert.success(MSG.orgnz.nameUpdated)
      setOpenModal(null)
      await invalidateOrgnzQueries(queryClient)
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
    }
  }, [selectedOrgnz, editOrgnzName, editMutation, alert, queryClient, setOpenModal])

  return {
    editOrgnzName,
    setEditOrgnzName,
    handleEditOpen,
    handleEditClose,
    handleEditConfirm,
    isEditing: editMutation.isPending,
  }
}
