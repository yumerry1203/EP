import { useRouter } from 'expo-router'
import { useRef, useState } from 'react'

import { AUTH_CODE_TIMER_SEC } from '@/shared/constants/auth'
import { useAuthTimer } from '@/shared/hooks/useAuthTimer'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useToastStore } from '@/shared/stores/toastStore'

import {
  useChangePhone,
  useSendSmsForChangePhone,
  useVerifySmsForChangePhone,
} from './useChangePhone'
import { usePhoneChangeForms } from './usePhoneChangeForms'

/**
 * 휴대전화번호 변경 페이지 상태/액션 훅
 * api: insertAuthSmsAuth(CP) → updateAuthSmsAuthVerify → updateChangePhone
 */
export const usePhoneChangePage = () => {
  const [step, setStep] = useState<1 | 2>(1)
  const router = useRouter()
  const { phoneForm, authCodeForm } = usePhoneChangeForms()
  const authTimer = useAuthTimer(step === 2, AUTH_CODE_TIMER_SEC)
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const authKeyRef = useRef<string | null>(null)

  const sendSmsMutation = useSendSmsForChangePhone()
  const verifySmsMutation = useVerifySmsForChangePhone()
  const changePhoneMutation = useChangePhone()

  const sendSms = async () => {
    const phoneNumber = phoneForm.getValues('phoneNumber')
    try {
      const authKey = await sendSmsMutation.mutateAsync(phoneNumber)
      authKeyRef.current = authKey
      setStep(2)
      authTimer.reset()
      // 성공 토스트는 useSendSmsForChangePhone.onSuccess 가 표시
    } catch {
      // 에러 표시는 전역 MutationCache.onError 담당 (서버 message 그대로, FE 폴백 없음)
    }
  }

  const handleSendSms = async () => {
    if (step !== 1) return
    const isPhoneValid = await phoneForm.trigger('phoneNumber')
    if (!isPhoneValid) return
    await sendSms()
  }

  const handleChangeClick = async () => {
    const isAuthValid = await authCodeForm.trigger()
    if (!isAuthValid) return

    const authKey = authKeyRef.current
    const authCode = authCodeForm.getValues('authCode')
    if (!authKey) {
      useToastStore.getState().error(MSG.phone.authInfoMissing)
      return
    }

    try {
      await verifySmsMutation.mutateAsync({ authKey, authCode })
      await changePhoneMutation.mutateAsync(authKey)
      useToastStore.getState().success(MSG.phone.changed)
      router.back()
    } catch {
      // 에러 표시는 전역 MutationCache.onError 담당 (서버 message 그대로, FE 폴백 없음)
    }
  }

  const handleResendClick = async () => {
    const confirmed = await showConfirm({
      title: '인증번호를 재전송하시겠습니까?',
      description:
        '인증번호 SMS 문자가 오지 않을 경우, 휴대폰 기기나 스팸 차단 앱에서 발신번호의 수신이 차단되어 있는지 확인해 주세요.',
      confirmText: '예',
      cancelText: '아니요',
    })

    if (!confirmed) return
    await sendSms()
  }

  const isChanging =
    verifySmsMutation.isPending || changePhoneMutation.isPending || sendSmsMutation.isPending

  return {
    step,
    phoneForm,
    authCodeForm,
    timerText: authTimer.format(),
    phoneNumber: phoneForm.watch('phoneNumber') ?? '',
    isSendSmsPending: sendSmsMutation.isPending,
    isChangeButtonDisabled: !authCodeForm.formState.isValid || isChanging,
    handleChangeClick,
    handleResendClick,
    handleSendSms,
  }
}
