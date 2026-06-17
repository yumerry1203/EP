import { useCallback, useEffect, useRef, useState } from 'react'

import { type SortableItem, SortableList } from '@/shared/components/sortable-list'
import { Badge } from '@/shared/ui/badge'
import { Popup } from '@/shared/ui/popup'

import { useAutoAssignOrder } from '../../useAutoAssignOrder'

export type NonResponderAutoAssignModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  optionScheduleNo?: number
}

export const NonResponderAutoAssignModal = ({
  open,
  onOpenChange,
  optionScheduleNo,
}: NonResponderAutoAssignModalProps) => {
  const { items: apiItems, isLoading, handleSave, isSaving } = useAutoAssignOrder(
    optionScheduleNo,
    open
  )

  const [sortableItems, setSortableItems] = useState<SortableItem[]>([])
  const initializedRef = useRef(false)

  // apiItems가 처음 도착하거나 모달이 새로 열릴 때 한 번만 초기화
  useEffect(() => {
    if (!open) {
      initializedRef.current = false
      setSortableItems([])
      return
    }
    if (!apiItems || initializedRef.current) return

    initializedRef.current = true

    // optionScheduleItemNo 오름차순 = 등록 순서 → 배지에 표시할 고정 옵션 번호
    const registrationOrder = [...apiItems].sort(
      (a, b) => a.optionScheduleItemNo - b.optionScheduleItemNo
    )
    const optionRankMap = new Map(
      registrationOrder.map((item, idx) => [item.optionScheduleItemNo, idx + 1])
    )

    // 우선순위가 이미 저장된 경우 해당 순서대로, 미설정(0)이면 등록 순서 유지
    const hasSavedPriority = apiItems.some((item) => item.autoAssignPriority > 0)
    const displayOrder = hasSavedPriority
      ? [...apiItems].sort((a, b) => a.autoAssignPriority - b.autoAssignPriority)
      : registrationOrder

    setSortableItems(
      displayOrder.map((item) => ({
        id: String(item.optionScheduleItemNo),
        value: item.itemName,
        removable: false,
        optionRank: optionRankMap.get(item.optionScheduleItemNo) ?? 0,
      }))
    )
  }, [open, apiItems])

  const handleConfirm = useCallback(async () => {
    const orderedItemNoList = sortableItems.map((item) => Number(item.id))
    const ok = await handleSave(orderedItemNoList)
    if (ok) {
      onOpenChange(false)
    }
  }, [sortableItems, handleSave, onOpenChange])

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="미응답자 자동 배정"
      size="md"
      titleAlign="center"
      cancelText="취소"
      confirmText="등록"
      onCancel={() => onOpenChange(false)}
      onConfirm={handleConfirm}
      confirmDisabled={isSaving || isLoading || optionScheduleNo == null}
    >
      <div className="flex flex-col gap-6 pb-2">
        {isLoading ? (
          <div className="flex items-center justify-center py-10 text-body-3 text-gray-2">
            불러오는 중...
          </div>
        ) : (
          <div className="flex gap-4">
            <div className="flex w-20 shrink-0 flex-col gap-3">
              {sortableItems.map((_, slotIndex) => (
                <div
                  key={`priority-slot-${slotIndex}`}
                  className="flex items-center py-6 text-body-1"
                >
                  {slotIndex + 1}순위
                </div>
              ))}
            </div>
            <div className="min-w-0 flex-1">
              <SortableList
                items={sortableItems}
                onChange={setSortableItems}
                className="gap-3"
                colorBlack
                renderItem={({ item, dragHandle }) => {
                  return (
                    <div className="flex h-[76px] min-w-0 items-center gap-8 rounded-xl bg-muted px-8 py-6">
                      <div className="flex min-w-0 flex-1 items-center gap-4">
                        <Badge variant="greenDeep">옵션 {item.optionRank}</Badge>
                        <span className="truncate text-title-7">{item.value}</span>
                      </div>
                      {dragHandle}
                    </div>
                  )
                }}
              />
            </div>
          </div>
        )}

        <ul className="flex flex-col gap-2 text-body-5 text-gray-2">
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-disabled-foreground2" aria-hidden />
            <span>
              설정한 순서에 따라 정원을 고려하여 위에서부터(순위별) 순차적으로 적용돼요.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-disabled-foreground2" aria-hidden />
            <span>
              자동 배정 순서를 설정한 이후 옵션 내용이 변경되어도 설정한 순서는 유지돼요.
            </span>
          </li>
          <li className="flex gap-2">
            <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-disabled-foreground2" aria-hidden />
            <span>옵션이 추가될 경우 다시 자동배정이 필요해요.</span>
          </li>
        </ul>
      </div>
    </Popup>
  )
}

NonResponderAutoAssignModal.displayName = 'NonResponderAutoAssignModal'
