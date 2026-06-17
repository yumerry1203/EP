import { getEventParticipantDashboard } from '@repo/api/event-participant'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
export const PARTICIPANT_DASHBOARD_QUERY_KEY = ['eventParticipant', 'dashboard'] as const

/**
 * 행사 참가자 대시보드 조회
 * POST .../event/participant/getEventParticipantDashboard
 * - 전체·대기·참가·불참 운영자/참가자 인원 수
 */
export const useGetEventParticipantDashboard = (eventCode: string | null | undefined) => {
  return useQuery({
    queryKey: [...PARTICIPANT_DASHBOARD_QUERY_KEY, eventCode],
    queryFn: () => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return getEventParticipantDashboard(eventCode)
    },
    enabled: !!eventCode,
    placeholderData: keepPreviousData,
  })
}
