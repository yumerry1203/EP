import type { EventRoomStayListDtoV1 } from '@repo/api/event-room'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { useReusableRoomList } from '@/entities/event/room/useReusableRoomList'
import { useCopyEventRoom } from '@/features/event/room/info-load/useCopyEventRoom'
import { DataGrid } from '@/shared/components/data-grid'
import { Popup } from '@/shared/ui/popup'

import { ROOM_INFO_LOAD_COLUMNS } from './RoomInfoLoadColumns'

export interface RoomInfoLoadModalProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  eventCode: string | null
  targetEventRoomStayNo: number | null
  scheduleDate: Date
  onLoadConfirm?: () => void
}

export const RoomInfoLoadModal = ({
  open,
  onOpenChange,
  eventCode,
  targetEventRoomStayNo,
  scheduleDate,
  onLoadConfirm,
}: RoomInfoLoadModalProps) => {
  const { data: reusableList = [], isLoading } = useReusableRoomList(
    eventCode,
    scheduleDate,
    open,
  )
  const [selectedRowId, setSelectedRowId] = useState<number | null>(null)
  const selected = useMemo(
    () => reusableList.find((r) => r.eventRoomStayNo === selectedRowId) ?? null,
    [reusableList, selectedRowId],
  )
  const { mutateAsync: copyRoom, isPending: isSubmitting } = useCopyEventRoom(onLoadConfirm)

  useEffect(() => {
    if (!open) {
      setSelectedRowId(null)
    }
  }, [open])

  const handleSelectionChange = useCallback(
    (e: { selectedRows: EventRoomStayListDtoV1[] }) => {
      setSelectedRowId(e.selectedRows[0]?.eventRoomStayNo ?? null)
    },
    [],
  )

  const handleConfirm = useCallback(async () => {
    if (!selected || targetEventRoomStayNo == null) return
    try {
      await copyRoom({
        sourceEventRoomStayNo: selected.eventRoomStayNo,
        targetEventRoomStayNo,
      })
      onOpenChange(false)
      setSelectedRowId(null)
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리 (모달은 유지)
    }
  }, [copyRoom, onOpenChange, selected, targetEventRoomStayNo])

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="등록된 객실 정보 불러오기"
      size="md"
      hideCancel
      confirmText="가져오기"
      confirmDisabled={!selected || targetEventRoomStayNo == null || isSubmitting}
      onConfirm={handleConfirm}
    >
      <div className="flex w-full flex-col gap-6">
        <DataGrid<EventRoomStayListDtoV1>
          data={reusableList}
          columns={ROOM_INFO_LOAD_COLUMNS}
          pageable={false}
          sortable={false}
          dataItemKey="eventRoomStayNo"
          selectedKey={selectedRowId != null ? String(selectedRowId) : null}
          isLoading={isLoading}
          borderless
          onSelectionChange={handleSelectionChange}
        />

        <ul className="flex flex-col gap-2 text-body-5 text-gray-2">
          <li className="flex gap-2 items-center">
            <span
              className="size-1 shrink-0 rounded-full bg-disabled-foreground2"
              aria-hidden
            />
            <span>
              선택한 일정의 객실 정보(명칭, 유형, 번호, 정원)와 배정 인원을 가져옵니다.
            </span>
          </li>
          <li className="flex gap-2 items-center">
            <span
              className="size-1 shrink-0 rounded-full bg-disabled-foreground2"
              aria-hidden
            />
            가져온 후{' '}
            <span className="text-danger">
              수정하는 내용은 동기화되지 않고, 해당 일정에만 개별 적용
            </span>
            됩니다.
          </li>
        </ul>
      </div>
    </Popup>
  )
}

RoomInfoLoadModal.displayName = 'RoomInfoLoadModal'
