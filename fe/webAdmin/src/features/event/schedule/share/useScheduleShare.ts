import { getEventScheduleShareCheck, updateEventScheduleShare } from '@repo/api/schedule'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { scheduleKeys, useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * 일정 공유 훅
 * 1) 공유 버튼 클릭 시 캐시/서버 조회로 사전 조건 6-1~6-5 검증
 * 2) 확인 팝업
 * 3) updateEventScheduleShare — 공유 실행
 * 4) invalidate (SCHEDULE_LIST + SCHEDULE_DASHBOARD + SCHEDULE_SHARE_CHECK)
 */
export const useScheduleShare = () => {
  const { alert } = useAlert()
  const eventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const queryClient = useQueryClient()
  const invalidate = useInvalidateSchedule()

  const mutation = useMutation({
    mutationFn: () => {
      if (!eventCode) throw new Error('eventCode가 없습니다.')
      return updateEventScheduleShare(eventCode)
    },
    onSuccess: () => invalidate(),
  })
  const { mutateAsync } = mutation

  const handleShare = useCallback(async () => {
    if (!eventCode) return

    // 1. 공유 버튼마다 최신 점검 — invalidate 후에도 getQueryData stale 캐시를 쓰지 않음
    let check
    try {
      check = await queryClient.fetchQuery({
        queryKey: scheduleKeys.shareCheck(eventCode),
        queryFn: () => getEventScheduleShareCheck(eventCode),
      })
    } catch {
      return
    }

    if (check.shareableYn !== 'Y') {
      const hasDateWithoutSchedule = check.blockingItemList.some(
        (item) => item.blockingType === 'DATE_WITHOUT_SCHEDULE'
      )
      if (hasDateWithoutSchedule) {
        await alert.error(MSG.schedule.shareUnregisteredDate)
        return
      }

      const hasParticipantNotRegistered = check.blockingItemList.some(
        (item) => item.blockingType === 'PARTICIPANT_NOT_REGISTERED'
      )
      if (hasParticipantNotRegistered) {
        await alert.error(MSG.schedule.shareParticipantNotRegistered)
        return
      }

      const optionErrorMessage =
        check.blockingItemList
          .map((item) => item.message)
          .filter(Boolean)
          .join('\n') || MSG.schedule.shareConditionFallback
      await alert.error(optionErrorMessage)
      return
    }

    // 2. 공유 확인 팝업
    const confirmed = await alert.confirm({
      description: MSG.schedule.shareConfirm,
      confirmText: MSG.schedule.shareConfirmButton,
      cancelText: MSG.common.cancel,
    })
    if (!confirmed) return

    // 3. 공유 실행
    await mutateAsync()
    await alert.success(MSG.schedule.shared)
  }, [eventCode, alert, queryClient, mutateAsync])

  return { handleShare, isSharing: mutation.isPending }
}
