import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
  TransportType,
} from '@repo/api/event-transport'
import { useEffect, useMemo, useState } from 'react'

import { cn } from '@/shared/lib/utils'
import { Popup } from '@/shared/ui/popup'

import { listReusableTransportsFromSchedules, resolveBoardingMinutesForForm } from '../../../transportForm.utils'
export interface TransportInfoLoadProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  transportType: TransportType
  /** 상위 그리드와 동일한 일정 목록 — 별도 `getEventTransportScheduleList` 호출 없음 */
  schedules: EventTransportScheduleListItem[]
  excludeEventTransportNo?: number
  onSelect: (item: EventTransportListItem) => void
}

export const TransportInfoLoad = ({
  open,
  onOpenChange,
  transportType,
  schedules,
  excludeEventTransportNo,
  onSelect,
}: TransportInfoLoadProps) => {
  const reusableList = useMemo(
    () =>
      open
        ? listReusableTransportsFromSchedules(schedules, transportType, excludeEventTransportNo)
        : [],
    [excludeEventTransportNo, open, schedules, transportType],
  )

  const [selectedNo, setSelectedNo] = useState<number>()

  useEffect(() => {
    if (open) setSelectedNo(undefined)
  }, [open])

  const handleConfirm = () => {
    const item = reusableList.find((i) => i.eventTransportNo === selectedNo)
    if (item) {
      onSelect(item)
      onOpenChange(false)
    }
  }

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title="기존 정보 불러오기"
      cancelText="취소"
      confirmText="불러오기"
      size="sm"
      confirmDisabled={!selectedNo}
      onConfirm={handleConfirm}
    >
      <div className="mb-4">
        <div className="flex items-start gap-[7px] p-3 bg-disabled rounded-md">
          <img src="/images/common/icon_tooltip_gray.svg" alt="" />
          <div className="text-m-11 text-gray-3">
            기존 정보를 불러오면 노선 정보를 제외한 교통수단 정보가 자동으로 입력되며, 노선 정보는
            일정에 따라 직접 입력해야 합니다.
          </div>
        </div>
        <div className="space-y-4 mt-6">
          {open && reusableList.length === 0 && (
            <div className="text-center text-body-2 text-gray-2 py-4">
              재사용 가능한 교통수단이 없습니다.
            </div>
          )}
          {reusableList.map((item) => (
            <div
              key={item.eventTransportNo}
              role="button"
              tabIndex={0}
              onClick={() => setSelectedNo(item.eventTransportNo)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  setSelectedNo(item.eventTransportNo)
                }
              }}
              className={cn(
                'flex flex-col gap-2 p-7 border rounded-xl cursor-pointer transition-colors',
                selectedNo === item.eventTransportNo
                  ? 'border-primary-gradient'
                  : 'border-input',
              )}
            >
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 w-[116px] text-body-3 text-gray-3">
                  <img
                    src={
                      item.transportType === 'BUS'
                        ? '/images/icons/icon_bus_circle.svg'
                        : '/images/icons/icon_airplane_circle.svg'
                    }
                    alt=""
                  />
                  {item.transportType === 'BUS' ? '버스 번호' : '항공편'}
                </div>
                <div className="text-body-2 text-gray-3">
                  {item.transportProviderName && `${item.transportProviderName} `}
                  {item.transportIdentifier}
                </div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 w-[116px] text-body-3 text-gray-3">
                  <img src="/images/icons/icon_seat_circle.svg" alt="" />
                  좌석 수
                </div>
                <div className="text-body-2 text-gray-3">{item.seatCapacityCount}석</div>
              </div>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-3 w-[116px] text-body-3 text-gray-3">
                  <img src="/images/icons/icon_clock_circle.svg" alt="" />
                  탑승 마감시간
                </div>
                <div className="text-body-2 text-gray-3">
                  {(() => {
                    const minutes = resolveBoardingMinutesForForm(item)
                    return minutes != null ? `출발 ${minutes}분 전` : '—'
                  })()}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </Popup>
  )
}

TransportInfoLoad.displayName = 'TransportInfoLoad'
