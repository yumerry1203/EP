import { updateCancelEventSchedule } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/**
 * 공유 후 일반 일정 취소(다건) — 선택 일정 중 일반 일정만 `updateCancelEventSchedule`로 취소한다.
 * 옵션일정은 개별 카드에서 취소(`useCancelOptionScheduleItem`)하므로 여기서 제외한다.
 * 시그니처·필터는 `useFullParticipation`과 동일(선택 id → eventScheduleCode 해소).
 */
export const useCancelSchedule = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)

  const mutation = useMutation({
    mutationFn: (eventScheduleCodeList: string[]) => {
      if (!selectedEventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return updateCancelEventSchedule({ eventCode: selectedEventCode, eventScheduleCodeList })
    },
    onSuccess: () => invalidate(),
  })
  const { mutateAsync } = mutation

  /** @returns 실제로 취소가 적용됐으면 `true` (성공 후 소비처에서 선택 체크박스 해제). */
  const handleCancelSchedule = useCallback(
    async (
      selectedSet: Set<string>,
      optionScheduleIdSet: Set<string>,
      scheduleCodeById: Map<string, string>
    ): Promise<boolean> => {
      const hasOptionInSelection = [...selectedSet].some((id) => optionScheduleIdSet.has(id))

      // 선택 id(eventScheduleNo) → eventScheduleCode 해소. 옵션일정은 개별 취소이므로 제외.
      const eventScheduleCodeList = [...selectedSet]
        .filter((id) => !optionScheduleIdSet.has(id))
        .map((id) => scheduleCodeById.get(id))
        .filter((code): code is string => Boolean(code))

      // 취소할 일반 일정이 없음 — 옵션만 선택했으면 안내 1회 후 종료
      if (eventScheduleCodeList.length === 0) {
        if (hasOptionInSelection) {
          await alert.info(MSG.schedule.cancelOptionOnlyGuide)
        }
        return false
      }

      const confirmed = await alert.confirm({
        description: MSG.schedule.cancelConfirm,
        confirmText: MSG.schedule.cancelConfirmButton,
        cancelText: MSG.common.close,
      })
      if (!confirmed) return false

      try {
        await mutateAsync(eventScheduleCodeList)
        await alert.success(MSG.schedule.canceled)
        return true
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
        return false
      }
    },
    [alert, mutateAsync]
  )

  return { handleCancelSchedule, isCanceling: mutation.isPending }
}
