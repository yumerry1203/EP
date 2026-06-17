import { useEffect, useRef, useState } from 'react'
import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { useAuthTimer } from '@/shared/hooks/useAuthTimer'
import { useDesignScale } from '@/shared/lib/design-scale'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import {
  AUTH_CODE_TIMER_SEC,
  FINDID_STEP_TITLE,
} from '../../signup.constants'
import { StepAuth } from '../../ui/SignupStepAuth'
import { StepName } from '../../ui/SignupStepName'
import { StepPhone } from '../../ui/SignupStepPhone'
import { useSignupForms } from '../../useSignupForms'
import { confirmResendSms } from '../confirmResendSms'
import { useFindId, useSendSmsForFindId, useVerifySmsForFindId } from '../useFindId'

/**
 * 아이디 찾기 페이지
 * 1단계: 이름 입력
 * 2단계: 휴대전화번호 입력 → insertSmsAuth(FI) (이름+전화번호) → authKey
 * 3단계: 인증번호 입력 → updateSmsAuthVerify(FIND_ID) + getFindId → select-id
 */
export const FindIdPage = () => {
  const [step, setStep] = useState(1)
  const [authKey, setAuthKey] = useState<string | null>(null)
  const { sw } = useDesignScale()

  // 인증 타이머 (step 3에서 활성화)
  const authTimer = useAuthTimer(step === 3, AUTH_CODE_TIMER_SEC)

  const forms = useSignupForms()
  const { mutate: sendSms, isPending: isSending } = useSendSmsForFindId()
  const { mutateAsync: verifySms, isPending: isVerifying } = useVerifySmsForFindId()
  const { mutateAsync: findId, isPending: isFinding } = useFindId()
  const isSubmitting = isVerifying || isFinding

  // 계정 없음(얼럿 [확인]) 시 아이디 찾기 화면을 1단계로 초기화 
  const resetToStart = () => {
    setStep(1)
    setAuthKey(null)
    forms.step1.reset()
    forms.step3.reset()
    forms.step4.reset()
  }

  const handleSendSms = () => {
    if (!forms.step3.formState.isValid) return
    const name = forms.step1.getValues('userName')
    const phoneNumber = forms.step3.getValues('phoneNumber')
    sendSms(
      { name, phoneNumber },
      {
        onSuccess: (key) => {
          setAuthKey(key)
          setStep(3)
          authTimer.reset()
          forms.step4.clearErrors('authCode')
        },
        onError: async (error) => {
          // 일치하는 계정 없음 → 얼럿 후 화면 초기화 (그 외 에러는 훅 onError 가 toast)
          const { code } = parseApiError(error)
          if (
            code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND_BY_NAME ||
            code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND
          ) {
            await useAlertStore.getState().showAlert('입력하신 정보와\n일치하는 계정을 찾을 수 없습니다.')
            resetToStart()
          }
        },
      },
    )
  }

  const handleResend = async () => {
    if (await confirmResendSms()) handleSendSms()
  }

  // 인증 시간 만료 시 인증번호 input 에 inline 에러 표시
  // prevSecRef 로 "sec 가 양수에서 0 으로 떨어지는 순간" 만 감지 → step 3 진입 직후 sec=0 초기값으로 인한 false-positive 회피
  const prevSecRef = useRef(authTimer.sec)
  useEffect(() => {
    if (
      step === 3 &&
      authKey &&
      prevSecRef.current > 0 &&
      authTimer.sec === 0
    ) {
      forms.step4.setError('authCode', {
        type: 'manual',
        message: '인증 시간이 만료되었습니다. 재확인해 주세요.',
      })
    }
    prevSecRef.current = authTimer.sec
  }, [step, authKey, authTimer.sec, forms.step4])

  const handleFindId = async () => {
    const name = forms.step1.getValues('userName')
    const phoneNumber = forms.step3.getValues('phoneNumber')
    const authCode = forms.step4.getValues('authCode')
    if (!authKey || !authCode) return
    try {
      const verified = await verifySms({ authKey, authCode })
      if (!verified) {
        // 인증 불일치 → 인증번호 input 에 inline 에러 표시
        forms.step4.setError('authCode', {
          type: 'manual',
          message: '인증번호를 다시 확인해 주세요.',
        })
        return
      }
      // 검증 성공 토스트는 useVerifySmsForFindId.onSuccess 에서 처리
      await findId({ name, phoneNumber, authKey })
    } catch {
      // 진짜 API 실패는 각 훅 onError 에서 toast 처리
    }
  }

  const step1Valid = forms.step1.formState.isValid
  const step2Valid = forms.step3.formState.isValid

  const handleStep1Next = () => {
    if (!step1Valid) return
    setStep(2)
    // 다음 step 의 input autoFocus 가 키보드 종류(한글→숫자)를 자동 전환
  }

  // 단계별 하단 버튼 — 라벨("다음")·스타일은 동일, 동작·활성/로딩만 분기
  const bottomButton =
    step === 1
      ? { disabled: !step1Valid, loading: false, onPress: handleStep1Next }
      : step === 2
        ? { disabled: !step2Valid, loading: isSending, onPress: handleSendSms }
        : { disabled: false, loading: isSubmitting, onPress: handleFindId }

  return (
    <BottomButtonLayout
      // 시안: 비활성(회색) "다음" 버튼이 항상 하단 노출 (키보드 위 sticky)
      button={
        <Button
          size="lg"
          variant="gradient"
          className="w-full rounded-none"
          loading={bottomButton.loading}
          disabled={bottomButton.disabled}
          onPress={bottomButton.onPress}
        >
          다음
        </Button>
      }
    >
      <View className="flex-col" style={{ paddingTop: sw(40), paddingBottom: sw(16), paddingHorizontal: sw(24) }}>
        {/* 스텝 타이틀 */}
        <Text variant="m-1" className="text-foreground" style={{ marginBottom: sw(40) }}>
          {FINDID_STEP_TITLE[step - 1]}
        </Text>

        <View className="flex-col">
          {/* 3단계: 인증번호 */}
          {step >= 3 && (
            <View style={{ marginBottom: sw(40) }}>
              <StepAuth
                form={forms.step4}
                timerText={authTimer.format()}
                onResend={handleResend}
                placeholder="숫자 6자리"
                onSubmit={handleFindId}
                onFocus={() => setStep(3)}
                autoFocus
              />
            </View>
          )}

          {/* 2단계: 휴대전화번호 */}
          {step >= 2 && (
            <View style={{ marginBottom: sw(40) }}>
              <StepPhone
                form={forms.step3}
                placeholder="숫자만 입력해 주세요"
                onSubmit={handleSendSms}
                onFocus={() => setStep(2)}
                autoFocus
              />
            </View>
          )}

          {/* 1단계: 이름 */}
          {step >= 1 && (
            <View>
              <StepName
                form={forms.step1}
                onNext={handleStep1Next}
                placeholder="가입 시 입력한 이름을 입력해 주세요."
                onInputFocus={() => setStep(1)}
                autoFocus
              />
            </View>
          )}
        </View>
      </View>
    </BottomButtonLayout>
  )
}

FindIdPage.displayName = 'FindIdPage'
