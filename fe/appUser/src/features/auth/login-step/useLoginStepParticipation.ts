import {
  getPendingEventsFromStepData,
  type LoginStepResponseV1,
  type ParticipationChoice,
  type PendingEventStepData,
  updateEventParticipation,
} from '@repo/api/auth'
import { useCallback, useMemo, useState } from 'react'

import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import {
  applyAppLoginStepResult,
  exitLoginStepToEvents,
} from '@/shared/lib/applyAppLoginStepResult'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useLoginStepSnapshotStore } from '@/shared/stores/loginStepSnapshotStore'
import { useToastStore } from '@/shared/stores/toastStore'

export type { ParticipationChoice }

export type PendingParticipationResult = {
  status: 'P' | 'NP'
  /** updateEventParticipation 응답 — confirmResult 시 다음 step 진행에 사용 */
  response: LoginStepResponseV1
}

/**
 * Step 3 — 행사 참가 응답 (api-docs participationStatus: P / NP / L)
 *
 * 시안 동선: 1행사 풀스크린 → 응답(P/NP) 직후 즉시 다음 step 으로 가지 않고
 * 참가/불참 결과 화면을 거쳐 사용자가 [확인] 누르면 다음 step apply.
 * L(나중에)은 결과 화면 없이 즉시 apply.
 */
export const useLoginStepParticipation = () => {
  const snapshot = useLoginStepSnapshotStore((s) => s.snapshot)
  const [submitting, setSubmitting] = useState(false)
  const [pendingResult, setPendingResult] = useState<PendingParticipationResult | null>(null)

  const events: PendingEventStepData[] = useMemo(() => {
    if (!snapshot?.stepData) return []
    return getPendingEventsFromStepData(snapshot.stepData)
  }, [snapshot])

  /**
   * 시안 패턴 — n건이라도 한 화면에 한 행사씩 처리. 응답 → 결과 → [확인] → snapshot 갱신 →
   * 자동으로 다음 행사 또는 다음 step(4/5/99) 으로 이동.
   */
  const currentEvent = events[0] ?? null

  const submit = useCallback(
    async (status: ParticipationChoice) => {
      if (!currentEvent || submitting) return
      setSubmitting(true)
      try {
        const result = await updateEventParticipation(currentEvent.eventCode, status)
        if (status === 'L') {
          await applyAppLoginStepResult(result, { currentStep: 3 })
          return
        }
        setPendingResult({ status, response: result })
      } catch (error) {
        const { code, message } = parseApiError(error, '')
        // case 02 (시안 APP_INV_01_P_2/4) — 마감 후 클릭: 서버가 EF_EVENT_CLOSED(37019) 를 던진다
        // (LoginServiceV1: 마감이면 참가상태 update 전에 throw → 이 호출로는 상태 변경 없음).
        // 마감 행사는 '미응답 행사'에 포함되지 않으므로, 안내 알럿 후 체이닝 없이 행사 탭으로 종료.
        if (code === BIZ_ERROR_CODES.EVENT_REGISTRATION_DEADLINE_PASSED) {
          if (message) await useAlertStore.getState().showAlert(message)
          exitLoginStepToEvents()
          return
        }
        if (message) useToastStore.getState().error(message)
      } finally {
        setSubmitting(false)
      }
    },
    [currentEvent, submitting]
  )

  const confirmResult = useCallback(async () => {
    if (!pendingResult) return
    const next = pendingResult.response
    setPendingResult(null)
    await applyAppLoginStepResult(next, { currentStep: 3 })
  }, [pendingResult])

  return {
    events,
    currentEvent,
    submitting,
    submit,
    pendingResult,
    confirmResult,
    hasSnapshot: !!snapshot,
  }
}
