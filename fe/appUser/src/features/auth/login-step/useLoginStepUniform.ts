import { isUniformOptionStepData, updateParticipantUniform } from '@repo/api/auth'
import { useCallback, useMemo, useState } from 'react'

import { getApiErrorMessage } from '@/shared/config/api'
import {
  applyAppLoginStepResult,
  exitLoginStepToEvents,
} from '@/shared/lib/applyAppLoginStepResult'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * Step 4 — 단체복 선택
 */
export const useLoginStepUniform = () => {
  const snapshot = useLoginStepSnapshotStore((s) => s.snapshot)
  const [submitting, setSubmitting] = useState(false)

  const stepData = useMemo(() => {
    if (!snapshot?.stepData || !isUniformOptionStepData(snapshot.stepData)) return null
    return snapshot.stepData
  }, [snapshot])

  const submit = useCallback(
    async (uniformOptionNo: number) => {
      if (!stepData) return
      setSubmitting(true)
      try {
        const result = await updateParticipantUniform(stepData.eventCode, uniformOptionNo)
        await applyAppLoginStepResult(result, { currentStep: 4 })
      } catch (error) {
        const message = getApiErrorMessage(error, '')
        if (message) useToastStore.getState().error(message)
      } finally {
        setSubmitting(false)
      }
    },
    [stepData]
  )

  // Step 4 단체복 선택 보류 → 행사 탭 진입 (추후 "행사 → 준비중 행사"에서 재선택)
  const skip = exitLoginStepToEvents

  return { stepData, submitting, submit, skip, hasSnapshot: !!snapshot }
}
