import type { QueryClient } from '@tanstack/react-query'

import { PARTICIPANT_DASHBOARD_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantDashboard'
import { PARTICIPANT_LIST_QUERY_KEY } from '@/entities/event/member/useGetEventParticipantList'
import {
  UNIFORM_SETTING_QUERY_KEY,
  UNIFORM_SETTING_QUERY_KEY_PREFIX,
} from '@/entities/event/member/useGetEventUniformSetting'

export const memberKeys = {
  participantList: () => PARTICIPANT_LIST_QUERY_KEY,
  participantDashboard: () => PARTICIPANT_DASHBOARD_QUERY_KEY,
  uniformSetting: () => UNIFORM_SETTING_QUERY_KEY_PREFIX,
} as const

/**
 * 특정 행사(eventCode) 기준 member 도메인 쿼리 무효화 SSOT.
 * 목록 · 대시보드 · 단체복 설정 — mutation 성공 후 이 함수만 호출(개별 `UNIFORM_SETTING_QUERY_KEY` invalidate 금지).
 * OpenAPI: `@repo/api/event-participant` 참가자·단체복 API와 entity queryKey 정합.
 */
export const invalidateMemberQueriesForEvent = async (qc: QueryClient, eventCode: string) => {
  await Promise.all([
    qc.invalidateQueries({ queryKey: PARTICIPANT_LIST_QUERY_KEY }),
    qc.invalidateQueries({ queryKey: [...PARTICIPANT_DASHBOARD_QUERY_KEY, eventCode] }),
    qc.invalidateQueries({ queryKey: UNIFORM_SETTING_QUERY_KEY(eventCode) }),
  ])
}
