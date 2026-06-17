import { updateEventScheduleParticipant } from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'
import { useCallback } from 'react'

import { useEventSelectionStore } from '@/entities/event/store'
import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

export const useFullParticipation = () => {
  const { alert } = useAlert()
  const invalidate = useInvalidateSchedule()
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)

  const mutation = useMutation({
    mutationFn: (eventScheduleCodeList: string[]) => {
      if (!selectedEventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      return updateEventScheduleParticipant({
        eventCode: selectedEventCode,
        eventScheduleCodeList,
        participantScope: 'ALL',
      })
    },
    onSuccess: () => invalidate(),
  })
  const { mutateAsync } = mutation

  /** @returns 실제로 전체참가가 적용됐으면 `true` (성공 후 소비처에서 선택 체크박스 해제). */
  const handleFullParticipation = useCallback(
    async (
      selectedSet: Set<string>,
      optionScheduleIdSet: Set<string>,
      scheduleCodeById: Map<string, string>
    ): Promise<boolean> => {
      const hasOptionInSelection = [...selectedSet].some((id) => optionScheduleIdSet.has(id))

      // 선택 id(eventScheduleNo) → eventScheduleCode 해소. OpenAPI eventScheduleCodeList는 일정코드 목록.
      // 옵션일정은 전체참가 대상이 아니므로 제외.
      const eventScheduleCodeList = [...selectedSet]
        .filter((id) => !optionScheduleIdSet.has(id))
        .map((id) => scheduleCodeById.get(id))
        .filter((code): code is string => Boolean(code))

      // 적용할 일반 일정이 없음 — 옵션만 선택했으면 안내 1회 후 종료(완료 alert 없음)
      if (eventScheduleCodeList.length === 0) {
        if (hasOptionInSelection) {
          await alert.info(MSG.schedule.fullParticipationOptionBlockedGuide)
        }
        return false
      }

      try {
        await mutateAsync(eventScheduleCodeList)
        // 옵션이 섞여 있었으면 제외 사실을 완료 메시지 1개로 합쳐 안내(경고+완료 2단 alert 방지)
        await alert.success(
          hasOptionInSelection
            ? MSG.schedule.fullParticipationDoneExcludingOption
            : MSG.schedule.fullParticipationDone
        )
        return true
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
        return false
      }
    },
    [alert, mutateAsync]
  )

  return { handleFullParticipation }
}
