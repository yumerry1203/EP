import {
  type EventScheduleParticipantCheckinDtoV1,
  getEventScheduleParticipantCheckinList,
} from '@repo/api/schedule'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { eventsCheckInListQueryKey } from '@/entities/event/queryKeys'

/**
 * 인원 체크 페이지용 참가자 표시 항목 — 카드 1줄 단위.
 *
 * `checkinYn`(서버) 를 디자인의 체크인/대기 Badge 로 매핑한다.
 * - `'Y'` → 체크인 완료 (참가)
 * - `'N'` → 미체크인 (대기)
 */
export interface CheckInParticipant {
  userClientNo: number
  name: string
  isCheckedIn: boolean
}

const toCheckInParticipant = (row: EventScheduleParticipantCheckinDtoV1): CheckInParticipant => ({
  userClientNo: row.userClientNo,
  name: row.nickname ?? '',
  isCheckedIn: row.checkinYn === 'Y',
})

/**
 * 일정 단위 인원 체크 — 일반 일정 카드의 "인원 N명 >" 버튼이 여는 페이지 데이터 (운영자 확인용).
 *
 * **모델**:
 * - 명단·카운트 모두 **일정 단위**(해당 일정 참가자 + 체크인 여부).
 * - "체크인" = `checkinYn === 'Y'` 수, "전체" = 일정 참가자 수.
 *
 * **데이터 소스**:
 * - `getEventScheduleParticipantCheckinList({ scheduleCode })` — 일정 참가자 + 체크인 여부 목록.
 *
 * **운영자 권한**: 외부에서 `enabled` 로 가드해 호출. (`OPERATOR_ROLES` 기반)
 *
 * @param scheduleCode 일정 코드(S/O) — `ScheduleItem.id`
 */
export const useEventCheckIn = (scheduleCode: string | undefined, enabled: boolean) => {
  const [waitingOnly, setWaitingOnly] = useState(false)

  const listQuery = useQuery({
    queryKey: eventsCheckInListQueryKey(scheduleCode),
    queryFn: () => {
      if (!scheduleCode) return Promise.reject(new Error('일정이 선택되지 않았습니다.'))
      return getEventScheduleParticipantCheckinList({ scheduleCode })
    },
    enabled: enabled && !!scheduleCode,
    staleTime: 1000 * 60 * 2,
  })

  const all = useMemo<CheckInParticipant[]>(
    () => (listQuery.data?.list ?? []).map(toCheckInParticipant),
    [listQuery.data?.list]
  )

  const participants = useMemo<CheckInParticipant[]>(
    () => (waitingOnly ? all.filter((p) => !p.isCheckedIn) : all),
    [all, waitingOnly]
  )

  const checkInCount = useMemo(() => all.filter((p) => p.isCheckedIn).length, [all])
  const totalCount = listQuery.data?.totalCount ?? all.length

  return {
    participants,
    checkInCount,
    totalCount,
    isLoading: listQuery.isPending,
    waitingOnly,
    setWaitingOnly,
  }
}
