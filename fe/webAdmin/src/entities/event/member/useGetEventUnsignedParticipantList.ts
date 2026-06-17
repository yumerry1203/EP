import {
  type EventUnsignedParticipantSearchRequestV1,
  getEventUnsignedParticipantList,
} from '@repo/api/event-participant'
import { keepPreviousData, useQuery } from '@tanstack/react-query'

export const UNSIGNED_PARTICIPANT_LIST_QUERY_KEY = ['eventParticipant', 'unsignedList'] as const

/**
 * 미가입자 목록 조회 (서버 페이지네이션)
 * POST .../event/participant/getEventUnsignedParticipantList
 */
export const useGetEventUnsignedParticipantList = (
  params: EventUnsignedParticipantSearchRequestV1 | null,
  enabled = true,
) => {
  return useQuery({
    queryKey: [...UNSIGNED_PARTICIPANT_LIST_QUERY_KEY, params],
    queryFn: () => {
      if (params == null) {
        return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      }
      return getEventUnsignedParticipantList(params)
    },
    enabled: enabled && params != null,
    placeholderData: keepPreviousData,
  })
}
