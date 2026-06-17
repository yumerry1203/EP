import { useMemo } from 'react'

import type { OrgnzMember } from '@/features/company/orgnz/types'
import { DataGrid } from '@/shared/components/data-grid'
import { Popup } from '@/shared/ui/popup'

import { makeOrgnzViewMembersColumns } from './OrgnzViewMembersColumns'

export interface OrgnzViewMembersModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  members: OrgnzMember[]
  onRemoveMember?: (id: string) => void
  onConfirm: () => void
}

export const OrgnzViewMembersModal = ({
  open,
  onOpenChange,
  members,
  onRemoveMember,
  onConfirm,
}: OrgnzViewMembersModalProps) => {
  const columns = useMemo(() => makeOrgnzViewMembersColumns(onRemoveMember), [onRemoveMember])

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="구성원 보기"
      confirmText="확인"
      hideCancel
      size="sm"
      onConfirm={onConfirm}
    >
      <div className="space-y-2 mb-4">
        <div className="text-body-4 text-gray-3">
          총 <span className="text-primary-100 text-body-3">{members.length}</span>명
        </div>
        <DataGrid
          data={members}
          columns={columns}
          pageable={false}
          borderless
          className="overflow-y-auto"
        />
      </div>
    </Popup>
  )
}

OrgnzViewMembersModal.displayName = 'OrgnzViewMembersModal'
