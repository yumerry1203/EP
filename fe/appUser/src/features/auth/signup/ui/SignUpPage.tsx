import IconTooltipGray2 from '@assets/images/common/icon_tooltip_gray2.svg'
import { router } from 'expo-router'
import { useEffect, useState } from 'react'
import { Keyboard, View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { useAuthTimer } from '@/shared/hooks/useAuthTimer'
import { toHref } from '@/shared/lib/router'
import { cn } from '@/shared/lib/utils'
import { useAlertStore } from '@/shared/stores/alertStore'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import {
  AUTH_CODE_TIMER_SEC,
  SIGNUP_STEP_TITLE,
} from '../../signup.constants'
import { useSignupStore } from '../../signupStore'
import type { Step3Data } from '../../types'
import { StepAuth } from '../../ui/SignupStepAuth'
import { StepBirthDate } from '../../ui/SignupStepBirthDate'
import { StepGender } from '../../ui/SignupStepGender'
import { StepName } from '../../ui/SignupStepName'
import { StepPhone } from '../../ui/SignupStepPhone'
import { useSignupForms } from '../../useSignupForms'
import { useSendSms, useVerifySmsForSignup } from '../useSignUp'
import { useSignupFlow } from '../useSignupFlow'
import { BirthDatePickerModal } from './BirthDatePickerModal'
import { SignUpTermsPopup } from './SignUpTermsPopup'

/**
 * 회원가입 5단계 플로우 페이지
 * 1단계: 이름 확인
 * 2단계: 성별 선택
 * 3단계: 생년월일 선택 (캘린더 picker — 후속)
 * 4단계: 휴대전화번호 입력 → 번호 완성 시 약관 팝업
 * 5단계: 인증번호 입력 → 다음(설정 비밀번호로)
 */
export const SignUpPage = () => {
  const inviteUserName = useSignupStore((s) => s.inviteUserName)
  const finalUserName = useSignupStore((s) => s.finalUserName)
  const setFinalUserName = useSignupStore((s) => s.setFinalUserName)
  const setGender = useSignupStore((s) => s.setGender)
  const birthDate = useSignupStore((s) => s.birthDate)
  const setBirthDate = useSignupStore((s) => s.setBirthDate)
  const [termsOpen, setTermsOpen] = useState(false)
  const [birthDatePickerOpen, setBirthDatePickerOpen] = useState(false)
  const [step, setStep] = useState(1)
  const [authKey, setAuthKey] = useState<string | null>(null)
  const [isNameFocused, setIsNameFocused] = useState(false)

  const forms = useSignupForms(inviteUserName ?? undefined)
  const phoneNumber = forms.step3.watch('phoneNumber')
  const currentUserName = forms.step1.watch('userName') ?? ''

  /**
   * 회원가입 페이지가 stack pop 으로 unmount 될 때 signupStore 전체 리셋.
   * - setting-pw 로 router.push 한 동안엔 signup 이 stack 에 잔류하므로 unmount 안 됨 → state 유지(이어하기)
   * - 사용자가 signup 자체를 뒤로 나가면 unmount → invite·form·SMS·약관 데이터 전부 초기화
   * - 다음 회원가입 진입은 invite-email → setInviteData() 부터 깨끗하게 시작
   */
  useEffect(() => {
    return () => {
      useSignupStore.getState().clearInviteData()
    }
  }, [])

  // 전화번호 완성 시 약관 팝업 자동 오픈
  useSignupFlow({ step, phoneNumber, setTermsOpen })

  // 인증번호 타이머 (step 5에서 활성화)
  const authTimer = useAuthTimer(step === 5, AUTH_CODE_TIMER_SEC)

  const sendSmsMutation = useSendSms()
  const verifySmsMutation = useVerifySmsForSignup()

  /**
   * 이름 input 값 변경을 store(finalUserName) 에 자동 동기화.
   * → 사용자가 "확인" 버튼을 누르지 않더라도 마지막 insertInviteSignup payload 에 최신 이름 반영.
   * "확인" 버튼은 step 진행 + 시각적 commit 피드백 역할로 유지.
   */
  useEffect(() => {
    const subscription = forms.step1.watch((data, info) => {
      if (info.name !== 'userName') return
      const trimmed = (data.userName ?? '').trim()
      if (!trimmed) return
      const current = useSignupStore.getState().finalUserName
      if (trimmed !== current) {
        setFinalUserName(trimmed)
      }
    })
    return () => subscription.unsubscribe()
  }, [forms.step1, setFinalUserName])

  /**
   * 이름 확인 버튼 비활성화 조건:
   * - (step > 1) AND (focus 아님) AND (현재 입력값 === finalUserName)
   */
  const isStep1ConfirmDisabled =
    step > 1 && !isNameFocused && currentUserName.trim() === (finalUserName ?? '')

  const handleStep1Next = () => {
    const userName = forms.step1.getValues('userName').trim()
    if (!userName) return
    setFinalUserName(userName)
    // 키보드 닫고 focus state 명시적 reset → 버튼이 disabled 로 전환되어 "저장 완료" 시각 피드백
    Keyboard.dismiss()
    setIsNameFocused(false)
    // 첫 확정에서만 다음 step 으로 진행. 이후 재확정은 이름만 갱신.
    if (step === 1) setStep(2)
  }

  const handleStep2Next = () => {
    const g = forms.step2.getValues('gender')
    if (g) setGender(g === 'male' ? 'M' : 'F')
    // 첫 선택에서만 다음 step 으로 진행. 이후 진입 시 step 역행 방지.
    if (step === 2) setStep(3)
  }

  const handleBirthDatePress = () => {
    setBirthDatePickerOpen(true)
  }

  const handleBirthDateSelect = (picked: string) => {
    setBirthDate(picked)
    if (step === 3) setStep(4)
  }

  const onStep4Submit = async (data: Step3Data) => {
    try {
      const key = await sendSmsMutation.mutateAsync(data)
      setAuthKey(key)
      setStep(5)
    } catch {
      // error handled by mutation onError
    }
  }

  const handleStep5Next = async () => {
    const authCode = forms.step4.getValues('authCode')
    if (!authKey || !authCode) return
    try {
      const verified = await verifySmsMutation.mutateAsync({ authKey, authCode })
      if (verified) {
        router.push(toHref('/(auth)/setting-pw'))
        return
      }
      // 인증번호 불일치 → 인증번호 input 에 inline 에러 표시 (Figma 6448:2070 매칭)
      forms.step4.setError('authCode', {
        type: 'manual',
        message: '인증번호를 다시 확인해 주세요.',
      })
    } catch {
      // API 실패는 mutation onError 가 toast 로 처리
    }
  }

  const handleResend = async () => {
    const ok = await useAlertStore.getState().showConfirm({
      title: '인증번호를 재전송하시겠습니까?',
      description: `인증번호 SMS가 오지 않을 경우,\n휴대폰 기기/스팸 차단 앱에서\n${phoneNumber}의 차단 여부를 확인해 주세요.`,
      cancelText: '아니요',
      confirmText: '예',
    })
    if (!ok) return
    authTimer.reset()
    forms.step4.clearErrors('authCode')
    try {
      // 재전송으로 새 authKey 가 발급되므로 반드시 state 를 갱신.
      // 누락 시 verify 단계에서 이전 authKey + 새 SMS 코드 조합으로 호출되어 실패.
      const key = await sendSmsMutation.mutateAsync(forms.step3.getValues())
      setAuthKey(key)
    } catch {
      // 실패 toast 는 mutation onError 가 처리
    }
  }
  return (
    <BottomButtonLayout
      button={
        step === 5 ? (
          <Button
            variant="gradient"
            size="lg"
            className="w-full rounded-none"
            loading={verifySmsMutation.isPending}
            onPress={handleStep5Next}
          >
            다음
          </Button>
        ) : null
      }
    >
      <View className="px-6 pt-2.5 pb-4">
        {/* 스텝 타이틀 */}
        <Text variant="m-1" className="text-foreground">
          {SIGNUP_STEP_TITLE[step - 1]}
        </Text>

        {/* 5단계: 인증번호 */}
        {step >= 5 && (
          <StepAuth
            form={forms.step4}
            timerText={authTimer.format()}
            onResend={handleResend}
            className="mt-2.5"
            placeholder="숫자 6자리"
          />
        )}

        {/* 4단계: 휴대전화번호 */}
        {step >= 4 && (
          <StepPhone
            form={forms.step3}
            className="mt-4"
            placeholder="숫자만 입력해 주세요."
          />
        )}

        {/* 3단계: 생년월일 (신규 — 캘린더 picker 는 후속) */}
        {step >= 3 && (
          <StepBirthDate
            value={birthDate ?? ''}
            onPress={handleBirthDatePress}
            className="mt-2.5"
          />
        )}

        {/* 2단계: 성별 */}
        {step >= 2 && (
          <StepGender
            form={forms.step2}
            onNext={handleStep2Next}
            className="mt-2.5"
          />
        )}

        {/* 1단계: 이름 */}
        {step >= 1 && (
          <View className="mt-2.5">
            <StepName
              form={forms.step1}
              onNext={handleStep1Next}
              placeholder="이름을 입력해 주세요."
              onInputFocus={() => setIsNameFocused(true)}
              onInputBlur={() => setIsNameFocused(false)}
            />
            <Button
              size="lg"
              variant="common"
              disabled={isStep1ConfirmDisabled}
              className={cn('w-full mt-2', isStep1ConfirmDisabled && 'border-0')}
              onPress={handleStep1Next}
            >
              확인
            </Button>
            <View className="flex-row gap-1 mt-4 items-center">
              <IconTooltipGray2 width={24} height={24} />
              <Text variant="m-11" className="text-gray-2 flex-1">
                이름 변경 필요 시, 수정 후 [확인] 버튼을 클릭해 주세요
              </Text>
            </View>
          </View>
        )}
      </View>

      {/* 약관 동의 팝업 */}
      <SignUpTermsPopup
        open={termsOpen}
        onOpenChange={setTermsOpen}
        onConfirm={async () => {
          await onStep4Submit(forms.step3.getValues())
        }}
        isSubmitting={sendSmsMutation.isPending}
      />

      {/* 생년월일 달력 */}
      <BirthDatePickerModal
        open={birthDatePickerOpen}
        selectedBirthDate={birthDate}
        onOpenChange={setBirthDatePickerOpen}
        onSelect={handleBirthDateSelect}
      />
    </BottomButtonLayout>
  )
}

SignUpPage.displayName = 'SignUpPage'
