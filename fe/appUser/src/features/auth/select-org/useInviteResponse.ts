import { updateAcceptInvite, updateRejectInvite } from '@repo/api/invite'
import { useCallback, useState } from 'react'

import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useToastStore } from '@/shared/stores/toastStore'

import { removeClientSelectItem } from './lib/clientSelect'

interface InviteTarget {
  userClientNo: number
  userInviteNo?: number | null
  clientName: string
  orgnzName: string
}

/**
 * 초대 응답 (수락/거절) Hook — Step 2 의 초대 항목용
 *
 * 수락 후 서버 step 응답은 `applyAppLoginStepResult` 로 일괄 처리한다.
 * - `reagreeTermsList` / `pendingEventList` / step 3~5 분기를 누락하지 않는다.
 * - selectClient 흐름과 충돌하지 않도록 `currentStep: 2` 로 현재 화면 기준 분기만 막는다.
 */
export const useInviteResponse = () => {
  const [respondingId, setRespondingId] = useState<number | null>(null)
  const [respondingMode, setRespondingMode] = useState<'accept' | 'reject' | null>(null)

  const handleAccept = useCallback(async (target: InviteTarget) => {
    if (target.userInviteNo == null) {
      useToastStore.getState().error(MSG.auth.inviteInfoInvalid)
      return
    }
    setRespondingId(target.userClientNo)
    setRespondingMode('accept')
    try {
      const result = await updateAcceptInvite(target.userInviteNo)
      // acceptInvite 응답은 LoginCompleteStepData + AT/RT 평탄화(flat) 구조(InviteAcceptLoginResponse, OpenAPI 정합).
      // applyAppLoginStepResult 는 LoginStepResponseV1(nested stepData) 를 받으므로 step 99(LOGIN_COMPLETE) 형태로 래핑한다.
      await applyAppLoginStepResult(
        {
          stepNo: 99,
          stepData: result,
          accessToken: result.accessToken,
          refreshToken: result.refreshToken,
        },
        {
          currentStep: 2,
          successMessage: `${target.clientName} ${target.orgnzName}의 초대를 수락하였습니다.`,
        }
      )
    } catch (error) {
      const { code, message } = parseApiError(error, '')
      if (code === BIZ_ERROR_CODES.DEVICE_CONFLICT) {
        void useAlertStore.getState().showAlert(message, '다른 기기에서 로그인 중')
        return
      }
      if (message) useToastStore.getState().error(message)
    } finally {
      setRespondingId(null)
      setRespondingMode(null)
    }
  }, [])

  const handleReject = useCallback(async (target: InviteTarget) => {
    if (target.userInviteNo == null) {
      useToastStore.getState().error(MSG.auth.inviteInfoInvalid)
      return
    }
    const confirmed = await useAlertStore.getState().showConfirm({
      title: '초대 거절 시 재수락이 불가합니다.\n거절하시겠습니까?',
      confirmText: '예',
      cancelText: '아니요',
    })
    if (!confirmed) return

    setRespondingId(target.userClientNo)
    setRespondingMode('reject')
    try {
      await updateRejectInvite(target.userInviteNo)
      const store = useAuthFlowStore.getState()
      if (store.tempToken == null) {
        store.clearClientSelect()
      } else {
        store.setClientSelect(
          store.tempToken,
          removeClientSelectItem(store.clientSelectList, target.userClientNo)
        )
      }
      useToastStore
        .getState()
        .info(`${target.clientName} ${target.orgnzName}의 초대를 거절하였습니다.`)
    } catch (error) {
      const { message } = parseApiError(error, '')
      if (message) useToastStore.getState().error(message)
    } finally {
      setRespondingId(null)
      setRespondingMode(null)
    }
  }, [])

  return { respondingId, respondingMode, handleAccept, handleReject }
}
