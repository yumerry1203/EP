import type { EventTransportScheduleListItem } from '@repo/api/event-transport'
import { Plus } from 'lucide-react'
import { memo, useCallback, useState } from 'react'

import { Button } from '@/shared/ui/button'

import { TransportFormModal } from './form/ui/popup/TransportFormModal'
import { TransportCard } from './TransportCard'
import { useDeleteBulkTransport } from './useTransportList'
interface AccordionContentsProps {
  eventScheduleNo: number
  /** 등록 시 출·도착 API 기본값에 사용 (그리드 행 = 일정) */
  schedule: EventTransportScheduleListItem
  /** 그리드 최상위 조회 결과 — 팝업에서 동일 API 재호출 없이 재사용 */
  eventScheduleListForReuse: EventTransportScheduleListItem[]
}

export const AccordionContents = memo(
  ({
    eventScheduleNo,
    schedule,
    eventScheduleListForReuse,
  }: AccordionContentsProps) => {
  const transportList = schedule.transportList ?? []
  const { handleDeleteSelected, isPending: isDeleting } = useDeleteBulkTransport()

  const [checkedIds, setCheckedIds] = useState<number[]>([])
  const [openAdd, setOpenAdd] = useState(false)
  const [addFormResetKey, setAddFormResetKey] = useState(0)

  const handleOpenAdd = useCallback(() => {
    setAddFormResetKey((k) => k + 1)
    setOpenAdd(true)
  }, [])

  const toggleCheck = useCallback((eventTransportNo: number) => {
    setCheckedIds((prev) =>
      prev.includes(eventTransportNo)
        ? prev.filter((v) => v !== eventTransportNo)
        : [...prev, eventTransportNo]
    )
  }, [])

  const handleBulkDelete = useCallback(() => {
    void handleDeleteSelected(checkedIds, eventScheduleNo, () => setCheckedIds([]))
  }, [checkedIds, eventScheduleNo, handleDeleteSelected])

  return (
    <>
      <div className="flex justify-between items-end mb-4">
        <div className="flex items-center gap-3">
        {checkedIds.length > 0 && (
            <Button
              variant="border"
              size="sm"
              onClick={handleBulkDelete}
              disabled={isDeleting}
            >
              선택 삭제
            </Button>
          )}
          <div className="text-body-4">
            총 <span className="text-body-3 text-primary">{transportList.length}</span>건
          </div>
        </div>
        <Button variant="secondary" onClick={handleOpenAdd}>
          <Plus className="h-4 w-4 mr-1" />
          교통수단 등록
        </Button>
      </div>

      {transportList.length > 0 ? (
        <div className="flex flex-col gap-4">
          {transportList.map((item) => (
            <TransportCard
              key={item.eventTransportNo}
              item={item}
              eventScheduleNo={eventScheduleNo}
              scheduleName={schedule.scheduleName}
              scheduleDeparturePlaceName={schedule.departurePlaceName}
              scheduleArrivalPlaceName={schedule.arrivalPlaceName}
              eventScheduleListForReuse={eventScheduleListForReuse}
              checked={checkedIds.includes(item.eventTransportNo)}
              onCheck={toggleCheck}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center bg-disabled rounded-xl h-[200px] text-body-1 text-gray-1">
          등록된 교통수단이 없습니다.
          <div className="flex items-center gap-2 mt-1">
            <span className="py-1 px-3 text-white bg-disabled-foreground2 rounded-sm text-body-6">
              + 교통수단 등록
            </span>
            버튼을 눌러 교통수단 등록 후 탑승인원을 배정해 주세요.
          </div>
        </div>
      )}

      <TransportFormModal
        open={openAdd}
        onOpenChange={setOpenAdd}
        title="교통수단 등록"
        eventScheduleNo={eventScheduleNo}
        eventScheduleListForReuse={eventScheduleListForReuse}
        formResetKey={addFormResetKey}
      />
    </>
  )
},
)

AccordionContents.displayName = 'AccordionContents'
