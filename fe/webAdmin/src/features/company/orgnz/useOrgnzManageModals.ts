/**
 * 조직 관리 팝업 열림/닫힘 및 선택 상태 훅
 * - mutation·excel·이름 수정·삭제·이동 로직은 전용 훅으로 분리:
 *   useOrgnzNameEdit / useOrgnzDelete / useOrgnzMemberMove / useOrgnzExcel
 */
import { useCallback, useState } from 'react'

import { type TreeDataItem } from '@/shared/components/tree-list'

import type { OrgnzModalType } from './types'

export const useOrgnzManageModals = () => {
  const [openModal, setOpenModal] = useState<OrgnzModalType | null>(null)
  const [selectedOrgnz, setSelectedOrgnz] = useState<TreeDataItem | undefined>()
  const [selectedMoveOrgnz, setSelectedMoveOrgnz] = useState<TreeDataItem | undefined>()

  const closeModal = useCallback(() => setOpenModal(null), [])

  return {
    openModal,
    selectedOrgnz,
    selectedMoveOrgnz,
    setOpenModal,
    setSelectedOrgnz,
    setSelectedMoveOrgnz,
    closeModal,
  }
}
