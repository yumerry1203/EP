import { format } from 'date-fns'
import { ko } from 'date-fns/locale'

import type { RoomAssignmentScheduleProps } from '@/features/event/room/types'
import { DatePicker } from '@/shared/components/date-picker'/** 월 라벨 + 날짜 입력 */
export const RoomAssignmentDateSection = ({
  scheduleDate,
  onScheduleDateChange,
  scheduleDateMin,
  scheduleDateMax,
}: RoomAssignmentScheduleProps) => {
  return (
    <div className="flex flex-col gap-3">
      <p className="text-title-6">
        {format(scheduleDate, 'yyyy년 M월', { locale: ko })}
      </p>
      <DatePicker
        value={scheduleDate}
        onChange={(d) => d && onScheduleDateChange(d)}
        className="w-[417px]"
        minDate={scheduleDateMin}
        maxDate={scheduleDateMax}
      />
    </div>
  )
}

RoomAssignmentDateSection.displayName = 'RoomAssignmentDateSection'
