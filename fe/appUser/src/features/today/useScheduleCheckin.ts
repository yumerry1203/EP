import { insertScheduleCheckin } from '@repo/api/today'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { haptic } from '@/shared/lib/haptic'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'
import { useToastStore } from '@/shared/stores/toastStore'

import { TODAY_QUERY_KEY } from './queryKeys'

/**
 * 일정 셀프 체크인 — 체크인 모달(APP_TODAY_010104_POP) "체크인하기" 액션.
 *
 * 서버: `POST /today/insertScheduleCheckin` (scheduleCode)
 * 성공 시 다크 토스트(디자인 rgba(26,26,26,0.80) = info 타입) + TODAY 데이터 무효화로
 * 체크인 상태 최신화.
 */
export const useScheduleCheckin = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (scheduleCode: string) => insertScheduleCheckin({ scheduleCode }),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().info('체크인이 완료되었어요!\n즐거운 일정 되세요 😊')
      // 모달 닫기 + dismissed 기록 — refetch 전까지 stale 목록으로 재오픈되는 race 방지
      useCheckinModalStore.getState().dismissCheckin()
      queryClient.invalidateQueries({ queryKey: TODAY_QUERY_KEY })
    },
  })
}
