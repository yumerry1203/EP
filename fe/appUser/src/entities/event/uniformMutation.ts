import type { QueryClient } from '@tanstack/react-query'

import {
  eventsParticipantDetailQueryKey,
  eventsParticipantSelfQueryKey,
} from '@/entities/event/queryKeys'

/** 단체복 self 변경 mutation 파라미터 — features 간 twin hook 공유 타입 */
export interface UniformUpdateParams {
  /** 행사 코드 (서버 정본: eventNo → eventCode, event.id 전달) */
  eventCode: string
  /** ScheduleActionButton 인터페이스 유지용 — 내부에서 uniformOptionNo 로 전송 */
  optionNo: number
}

export const UNIFORM_UPDATED_MSG = '단체복 선택이 반영되었습니다.'

/**
 * 단체복 변경 성공 시 무효화할 쿼리 — TODAY + 참가자 상세/self.
 * useMutation 이 아니라 순수 캐시 유틸이므로 entities(read-only) 에 위치한다.
 */
export const invalidateUniformQueries = (
  qc: QueryClient,
  p: { eventCode?: string; userClientNo?: number; userCode?: string }
) => {
  // ['today'] prefix 매칭으로 TODAY_QUERY_KEY·todayByDateQueryKey 모두 무효화
  qc.invalidateQueries({ queryKey: ['today'] })
  qc.invalidateQueries({ queryKey: eventsParticipantDetailQueryKey(p.eventCode, p.userClientNo) })
  qc.invalidateQueries({ queryKey: eventsParticipantSelfQueryKey(p.eventCode, p.userCode) })
}
