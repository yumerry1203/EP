import { getEventOptionScheduleParticipantRegisteredList } from '@repo/api/event-option-schedule'
import { useQuery } from '@tanstack/react-query'

import { eventsOptionCheckInQueryKey } from '@/entities/event/queryKeys'

/**
 * 옵션 아이템 참가자(응답자) 명단 조회 — 옵션일정 보기 > "인원 N명 >" 모달.
 *
 * 옵션은 응답한 사람만 그 항목에 참가하므로, 여기서는 응답자(registered)만 노출한다.
 * (체크인/대기 구분이 필요한 화면은 `useOptionScheduleCheckIn` 을 쓴다.)
 *
 * `useGetScheduleParticipants`(일반 일정)의 옵션 버전 — 이름 목록 + 로딩만 반환.
 *
 * @param optionScheduleItemNo 옵션 아이템 번호
 * @param enabled 모달 open 등으로 조회 게이트
 */
export const useGetOptionScheduleParticipants = (
  optionScheduleItemNo: number | undefined,
  enabled: boolean
) => {
  const query = useQuery({
    // 동일 키로 useOptionScheduleCheckIn 의 registered 캐시와 공유
    queryKey: [...eventsOptionCheckInQueryKey(optionScheduleItemNo), 'registered'] as const,
    queryFn: () =>
      getEventOptionScheduleParticipantRegisteredList({
        optionScheduleItemNo: optionScheduleItemNo!,
        pageNum: 0,
        pageSize: 0,
      }),
    enabled: enabled && optionScheduleItemNo != null,
    staleTime: 1000 * 60 * 2,
  })

  const participants = (query.data?.list ?? []).map((p) => p.participantName)

  return {
    participants,
    isLoading: query.isPending,
  }
}
