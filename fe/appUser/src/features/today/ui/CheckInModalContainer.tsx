import type { TodayCheckinSchedule } from '@repo/api/today'
import { useMemo } from 'react'

import { formatYYYYMMDDHHMMTime } from '@/shared/lib/format'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'

import { useCheckinAutoOpen } from '../useCheckinAutoOpen'
import { useScheduleCheckin } from '../useScheduleCheckin'
import { CheckInModal, type CheckInModalTransport } from './CheckInModal'

/**
 * 체크인 모달 + 셀프 체크인 API 컨테이너 — store(푸시/자동감지 공통)로 구동.
 *
 * 서버 `checkinScheduleList`(진행중 행사 전체·viewType 무관·임박순)를 단일 소스로 사용한다.
 * 진행중 행사가 2개 이상이면 `eventDetail`(=scheduleDateGroupList)이 비므로, 최상위
 * `checkinScheduleList` 로 MULTI 모드에서도 체크인 대상을 찾는다.
 *
 * `pendingScheduleCode`(푸시 또는 `useCheckinAutoOpen`)에 해당하는 일정을 찾아 모달을 띄우고,
 * "체크인하기" → `useScheduleCheckin`(POST /today/insertScheduleCheckin). 대상이 없으면 null.
 *
 * @todo [TRANSPORT] checkinScheduleList 의 transportType/providerName/identifier 를
 *   공통코드 라벨·아이콘으로 매핑해 `transport`(버스/비행기 칩) prop 을 채운다.
 */
interface CheckInModalContainerProps {
  checkinScheduleList: TodayCheckinSchedule[]
}

interface CheckInScheduleView {
  scheduleName: string
  timeText: string
  place: string
  transport?: CheckInModalTransport
}

/** checkinScheduleList 에서 scheduleCode 로 일정을 찾아 모달 표시 데이터로 변환. 없으면 null. */
const findCheckInSchedule = (
  list: TodayCheckinSchedule[],
  scheduleCode: string
): CheckInScheduleView | null => {
  const row = list.find((schedule) => schedule.scheduleCode === scheduleCode)
  if (!row) return null
  return {
    scheduleName: row.scheduleName,
    timeText: `${formatYYYYMMDDHHMMTime(row.startDatetime)} ~ ${formatYYYYMMDDHHMMTime(row.endDatetime)}`,
    place: row.arrivalPlaceName ?? row.departurePlaceName,
  }
}

export const CheckInModalContainer = ({ checkinScheduleList }: CheckInModalContainerProps) => {
  const pendingScheduleCode = useCheckinModalStore((s) => s.pendingScheduleCode)
  const dismissCheckin = useCheckinModalStore((s) => s.dismissCheckin)
  const checkin = useScheduleCheckin()

  useCheckinAutoOpen(checkinScheduleList)

  const view = useMemo(
    () =>
      pendingScheduleCode ? findCheckInSchedule(checkinScheduleList, pendingScheduleCode) : null,
    [pendingScheduleCode, checkinScheduleList]
  )

  if (!pendingScheduleCode || !view) return null

  return (
    <CheckInModal
      open
      onOpenChange={(next) => {
        if (!next) dismissCheckin()
      }}
      scheduleName={view.scheduleName}
      timeText={view.timeText}
      place={view.place}
      transport={view.transport}
      checkInDisabled={checkin.isPending}
      onCheckIn={() => checkin.mutate(pendingScheduleCode)}
    />
  )
}

CheckInModalContainer.displayName = 'CheckInModalContainer'
