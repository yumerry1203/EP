import { isScheduleOptionStepData, updateScheduleOption } from '@repo/api/auth'
import { useCallback, useMemo, useState } from 'react'

import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import {
  applyAppLoginStepResult,
  exitLoginStepToEvents,
} from '@/shared/lib/applyAppLoginStepResult'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * Step 5 — 옵션일정 선택
 */
export const useLoginStepSchedule = () => {
  const snapshot = useLoginStepSnapshotStore((s) => s.snapshot)
  const [submitting, setSubmitting] = useState(false)

  const stepData = useMemo(() => {
    if (!snapshot?.stepData || !isScheduleOptionStepData(snapshot.stepData)) return null
    return snapshot.stepData
  }, [snapshot])

  const submit = useCallback(
    async (optionScheduleItemNo: number) => {
      if (!stepData) return
      setSubmitting(true)
      try {
        const result = await updateScheduleOption(stepData.optionScheduleNo, optionScheduleItemNo)
        await applyAppLoginStepResult(result, { currentStep: 5 })
      } catch (error) {
        const { code, message } = parseApiError(error, '')
        // 선택 불가. 안내 알럿 후 선택 화면 유지 → 사용자가 다른 옵션 재선택.
        if (
          code === BIZ_ERROR_CODES.OPTION_SCHEDULE_FULL ||
          code === BIZ_ERROR_CODES.OPTION_SCHEDULE_DEADLINE_EXPIRED ||
          code === BIZ_ERROR_CODES.OPTION_SCHEDULE_CANCELLED
        ) {
          if (message) await useAlertStore.getState().showAlert(message)
          return
        }
        if (message) useToastStore.getState().error(message)
      } finally {
        setSubmitting(false)
      }
    },
    [stepData]
  )

  // Step 5 옵션일정 선택 보류 → 행사 탭 진입 (추후 "행사 → 준비중 행사"에서 재선택)
  const skip = exitLoginStepToEvents

  return { stepData, submitting, submit, skip, hasSnapshot: !!snapshot }
}
