import {
  type EventOptionScheduleParticipantCandidateDtoV1,
  getEventOptionScheduleParticipantCandidateList,
  getEventOptionScheduleParticipantRegisteredList,
  getEventOptionScheduleParticipantSummary,
} from '@repo/api/event-option-schedule'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'

import { eventsOptionCheckInQueryKey } from '@/entities/event/queryKeys'

/**
 * 옵션 일정 인원 체크 — 카드 1줄 단위.
 *
 * 옵션은 응답한 사람만 그 일정에 참가하므로 "체크인" 의미가 일반 일정과 다르다.
 * - 응답자(registered) → 참가 Badge
 * - 미응답자(candidate, target ∖ registered) → 대기 Badge
 */
export interface OptionCheckInParticipant {
  userClientNo: number
  name: string
  isCheckedIn: boolean
}

const toRegistered = (
  row: EventOptionScheduleParticipantCandidateDtoV1,
): OptionCheckInParticipant => ({
  userClientNo: row.userClientNo,
  name: row.participantName,
  isCheckedIn: true,
})

const toCandidate = (
  row: EventOptionScheduleParticipantCandidateDtoV1,
): OptionCheckInParticipant => ({
  userClientNo: row.userClientNo,
  name: row.participantName,
  isCheckedIn: false,
})

const sortByName = (a: OptionCheckInParticipant, b: OptionCheckInParticipant) =>
  a.name.localeCompare(b.name, 'ko-KR')

/**
 * 옵션 일정 단위 인원 체크. 옵션 아이템 1개(`optionScheduleItemNo`) 기준.
 *
 * - 명단 = `Registered`(응답자) + `Candidate`(미응답자) 합산 (가나다순)
 * - 카운트 = `Summary.currentParticipantCount` / `Summary.targetCount`
 * - "대기자만 보기" 토글 시 미응답자만 노출
 */
export const useOptionScheduleCheckIn = (
  optionScheduleItemNo: number | undefined,
  enabled: boolean,
) => {
  const [waitingOnly, setWaitingOnly] = useState(false)
  const canFetch = enabled && optionScheduleItemNo != null
  const itemNo = optionScheduleItemNo ?? 0

  const summaryQuery = useQuery({
    queryKey: [...eventsOptionCheckInQueryKey(optionScheduleItemNo), 'summary'] as const,
    queryFn: () => getEventOptionScheduleParticipantSummary(itemNo),
    enabled: canFetch,
    staleTime: 1000 * 60 * 2,
  })

  const registeredQuery = useQuery({
    queryKey: [...eventsOptionCheckInQueryKey(optionScheduleItemNo), 'registered'] as const,
    queryFn: () =>
      getEventOptionScheduleParticipantRegisteredList({ optionScheduleItemNo: itemNo }),
    enabled: canFetch,
    staleTime: 1000 * 60 * 2,
  })

  const candidateQuery = useQuery({
    queryKey: [...eventsOptionCheckInQueryKey(optionScheduleItemNo), 'candidate'] as const,
    queryFn: () =>
      getEventOptionScheduleParticipantCandidateList({ optionScheduleItemNo: itemNo }),
    enabled: canFetch,
    staleTime: 1000 * 60 * 2,
  })

  const participants = useMemo<OptionCheckInParticipant[]>(() => {
    const registered = (registeredQuery.data?.list ?? []).map(toRegistered)
    const candidate = (candidateQuery.data?.list ?? []).map(toCandidate)
    const merged = [...registered, ...candidate].sort(sortByName)
    return waitingOnly ? merged.filter((p) => !p.isCheckedIn) : merged
  }, [registeredQuery.data?.list, candidateQuery.data?.list, waitingOnly])

  const checkInCount = summaryQuery.data?.currentParticipantCount ?? 0
  const totalCount = summaryQuery.data?.targetCount ?? 0

  return {
    participants,
    checkInCount,
    totalCount,
    isLoading:
      summaryQuery.isPending ||
      registeredQuery.isPending ||
      candidateQuery.isPending,
    waitingOnly,
    setWaitingOnly,
  }
}
