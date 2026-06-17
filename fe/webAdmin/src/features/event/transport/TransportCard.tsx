import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
} from '@repo/api/event-transport'
import { useCodeList } from '@repo/common-code'
import { memo, useCallback, useState } from 'react'

import { formatHm } from '@/shared/lib/format'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'

import { TransportAssignmentModal } from './assignment/ui/popup/TransportAssignmentModal'
import { TransportFormModal } from './form/ui/popup/TransportFormModal'

interface TransportCardProps {
  item: EventTransportListItem
  eventScheduleNo: number
  /** 인원 배정 모달 상단 일정 영역에 표시 */
  scheduleName: string
  /** 일정 출발지 (서버 v2: 위치 정보가 transport에서 schedule로 이동) */
  scheduleDeparturePlaceName?: string | null
  /** 일정 도착지 (서버 v2: 위치 정보가 transport에서 schedule로 이동) */
  scheduleArrivalPlaceName?: string | null
  /** 그리드 조회와 동일한 일정 목록 — 교통수단 수정 팝업 재조회 없이 전달 */
  eventScheduleListForReuse: EventTransportScheduleListItem[]
  checked: boolean
  onCheck: (eventTransportNo: number) => void
}

const TransportCardInner = ({
  item,
  eventScheduleNo,
  scheduleName,
  scheduleDeparturePlaceName,
  scheduleArrivalPlaceName,
  eventScheduleListForReuse,
  checked,
  onCheck,
}: TransportCardProps) => {
  const [openEdit, setOpenEdit] = useState(false)
  const [openAssignment, setOpenAssignment] = useState(false)

  const handleToggleCheck = useCallback(() => {
    onCheck(item.eventTransportNo)
  }, [item.eventTransportNo, onCheck])

  const handleOpenEdit = useCallback(() => {
    setOpenEdit(true)
  }, [])

  const handleOpenAssignment = useCallback(() => {
    setOpenAssignment(true)
  }, [])

  const { map: transportTypeLabel } = useCodeList('TRANSPORT_TYPE')
  // 아이콘만 transportType 으로 분기(공통코드 매핑 아이콘 없음), 라벨은 공통코드 map 사용
  const transportTypeIcon =
    item.transportType === 'BUS'
      ? '/images/icons/icon_bus.svg'
      : '/images/icons/icon_airplane.svg'

  return (
    <div className="px-7 py-6 border border-input rounded-xl">
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-4">
          <Checkbox
            id={String(item.eventTransportNo)}
            checked={checked}
            onCheckedChange={handleToggleCheck}
          />
          <label
            htmlFor={String(item.eventTransportNo)}
            className="flex items-center gap-3 text-title-7 cursor-pointer"
          >
            {item.transportProviderName && (
              <span className="text-gray-3">{item.transportProviderName}</span>
            )}
            {item.transportIdentifier}
            <span className="flex items-center gap-0.5 border border-input px-3 py-2 rounded-full text-body-6 text-gray-2">
              <img src={transportTypeIcon} alt="" />
              {transportTypeLabel[item.transportType ?? ''] ?? ''}
            </span>
          </label>
        </div>
        <div className="flex items-center">
          <div className="flex gap-8 mr-6">
            <div className="flex items-center">
              <div className="w-[96px] text-body-4 text-gray-1">배정 / 좌석수</div>
              <span className="text-body-5">
                {item.assignedCount} / {item.seatCapacityCount}
              </span>
            </div>
            <div className="flex items-center">
              <div className="w-[96px] text-body-4 text-gray-1">탑승 마감시간</div>
              <span className="text-body-5">
                {formatHm(item.boardingDeadlineTime)}
              </span>
            </div>
          </div>
          <Button variant="border" size="sm" className="mr-1" onClick={handleOpenEdit}>
            수정
          </Button>
          <Button variant="border" size="sm" onClick={handleOpenAssignment}>
            배정
          </Button>
        </div>
      </div>

      <TransportFormModal
        open={openEdit}
        onOpenChange={setOpenEdit}
        title="교통수단 수정"
        eventScheduleNo={eventScheduleNo}
        eventScheduleListForReuse={eventScheduleListForReuse}
        initialData={item}
      />
      <TransportAssignmentModal
        open={openAssignment}
        onOpenChange={setOpenAssignment}
        eventScheduleNo={eventScheduleNo}
        eventTransportNo={item.eventTransportNo}
        scheduleName={scheduleName}
        scheduleDeparturePlaceName={scheduleDeparturePlaceName}
        scheduleArrivalPlaceName={scheduleArrivalPlaceName}
        transportInfo={item}
      />
    </div>
  )
}

export const TransportCard = memo(TransportCardInner)

TransportCard.displayName = 'TransportCard'
