import { type ReactNode } from 'react'

import { type TreeDataItem, TreeList } from '@/shared/components/tree-list'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { NotificationUserIcon } from '@/shared/ui/icons'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
export interface OrgnzMoveModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  orgnzTreeData: TreeDataItem[]
  selectedMoveOrgnz: TreeDataItem | undefined
  onSelectMoveOrgnz: (orgnz: TreeDataItem | undefined) => void
  selectedMemberCount: number
  renderItem: (params: { item: TreeDataItem; isSelected: boolean }) => ReactNode
  onViewMembers: () => void
  onConfirm: () => void
  onCancel: () => void
}

export const OrgnzMoveModal = ({
  open,
  onOpenChange,
  orgnzTreeData,
  selectedMoveOrgnz,
  onSelectMoveOrgnz,
  selectedMemberCount,
  renderItem,
  onViewMembers,
  onConfirm,
  onCancel,
}: OrgnzMoveModalProps) => {
  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="구성원 조직 이동"
      cancelText="취소"
      confirmText="이동"
      confirmDisabled={!selectedMoveOrgnz}
      size="sm"
      onConfirm={onConfirm}
      onCancel={onCancel}
    >
      <div className="pb-5 flex flex-col h-full">
        <div className="flex items-end justify-between">
          <div className="flex flex-col gap-2">
            <div className="text-body-1">이동 구성원</div>
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-6 h-6 rounded-full bg-disabled-background flex items-center justify-center">
                  <NotificationUserIcon className="w-6 h-6 text-point-gray" />
                </div>
                <span>
                  <span className="text-title-8 text-primary-100">{selectedMemberCount}</span>
                  <span className="text-gray-3 text-body-1">명</span>
                </span>
              </div>
            </div>
          </div>
          <Button variant="muted" onClick={onViewMembers}>
            구성원 보기
          </Button>
        </div>

        <div className="flex flex-col flex-1 mt-8">
          <div className="text-body-1 mb-2">이동 조직 선택</div>
          <Input
            type="text"
            value={selectedMoveOrgnz?.name ?? ''}
            placeholder="이동 조직을 선택해 주세요."
            disabled
          />
          <div
            className={cn(
              'border border-input rounded-md mt-4',
              'overflow-y-auto [&::-webkit-scrollbar]:w-3 [&::-webkit-scrollbar-track]:bg-transparent [&::-webkit-scrollbar-track]:mr-1 [&::-webkit-scrollbar-thumb]:bg-point-gray [&::-webkit-scrollbar-thumb]:rounded-full [&::-webkit-scrollbar-thumb]:hover:bg-point-gray [&::-webkit-scrollbar-thumb]:border-1 [&::-webkit-scrollbar-thumb]:border-solid [&::-webkit-scrollbar-thumb]:border-transparent [&::-webkit-scrollbar-thumb]:bg-clip-padding'
            )}
          >
            <TreeList
              data={orgnzTreeData}
              onSelectChange={onSelectMoveOrgnz}
              renderItem={renderItem}
            />
          </div>
        </div>
      </div>
    </Popup>
  )
}

OrgnzMoveModal.displayName = 'OrgnzMoveModal'
