import { updateParticipantUniform } from '@repo/api/event-participant-self'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import {
  invalidateUniformQueries,
  UNIFORM_UPDATED_MSG,
  type UniformUpdateParams,
} from '@/entities/event/uniformMutation'
import { haptic } from '@/shared/lib/haptic'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 단체복 변경 mutation (행사 상세 — event-participant-self/updateParticipantUniform).
 * useUpdateTodayUniform·useUpdateScheduleUniform 과 쌍둥이 — mypage/updateMyUniform 폐지로 self 엔드포인트 통일.
 * entities·cross-feature 금지로 per-feature 복제 — 의미 로직은 entities/event/uniformMutation 단일 출처.
 */
export const useUpdateMyUniform = (
  eventCode: string | undefined,
  userClientNo: number | undefined,
  userCode: string | undefined
) => {
  const queryClient = useQueryClient()
  return useMutation({
    // 멱등(단체복 고정 옵션 덮어쓰기) — NETWORK/5xx 재시도 허용
    meta: { retryOnNetworkError: true },
    mutationFn: (params: UniformUpdateParams) =>
      updateParticipantUniform({ eventCode: params.eventCode, uniformOptionNo: params.optionNo }),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(UNIFORM_UPDATED_MSG)
      invalidateUniformQueries(queryClient, { eventCode, userClientNo, userCode })
    },
  })
}
