import {
  type EventParticipantSearchRequestV1,
  getEventParticipantList,
} from '@repo/api/event-participant'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
export const PARTICIPANT_LIST_QUERY_KEY = ['eventParticipant', 'list'] as const

/**
 * 행사 참가자 목록 조회
 * POST .../event/participant/getEventParticipantList
 * - eventCode 필수, 나머지 필터는 선택
 */
export const useGetEventParticipantList = (
  params: EventParticipantSearchRequestV1,
  searchSeq = 0
) => {
  return useQuery({
    queryKey: [...PARTICIPANT_LIST_QUERY_KEY, params, searchSeq],
    queryFn: () => {
      if (!params.eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return getEventParticipantList(params)
    },
    enabled: !!params.eventCode,
    placeholderData: keepPreviousData,
  })
}
