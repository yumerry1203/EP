import { Controller, type UseFormReturn } from 'react-hook-form'
import { Keyboard, View } from 'react-native'

import { numericInputAccessoryViewID } from '@/shared/lib/keyboard'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Text } from '@/shared/ui/text'

import type { Step4Data } from '../types'
import { StepSection } from './SignupStepSection'

interface StepAuthProps {
  form: UseFormReturn<Step4Data>
  timerText: string
  onResend: () => void
  className?: string
  placeholder?: string
  /** 키보드 Done(엔터) 시 호출 — verify 자동 진행 */
  onSubmit?: () => void
  /** 마운트 시 자동 포커스 */
  autoFocus?: boolean
  /** 입력 필드 포커스 콜백 (포커스된 필드에 맞춰 화면 타이틀 갱신용) */
  onFocus?: () => void
}

/**
 * 회원가입 4단계: 인증번호 입력
 * - 인증번호 입력 (6자리)
 * - 재전송 버튼
 */
export const StepAuth = ({
  form,
  timerText,
  onResend,
  className,
  placeholder,
  onSubmit,
  autoFocus = false,
  onFocus,
}: StepAuthProps) => {
  const { control, formState, clearErrors } = form
  const errorMessage = formState.errors.authCode?.message

  return (
    <StepSection label="인증번호" className={className}>
      <View className="relative">
        <Controller
          name="authCode"
          control={control}
          render={({ field }) => (
            <Input
              value={field.value}
              onChangeText={(text) => {
                // 숫자만 허용, 최대 6자리
                const cleaned = text.replace(/\D/g, '').slice(0, 6)
                field.onChange(cleaned)
                // 재입력 시 inline 에러 해제
                if (formState.errors.authCode) clearErrors('authCode')
                // 6자리 완성 시 키보드 자동 dismiss.
                // iOS number-pad 의 Done input accessory 가 KeyboardStickyView 에 의해
                // 키보드 일부로 인식되어 BottomButtonLayout 의 "다음" 버튼이 떠 있는 증상 우회.
                if (cleaned.length === 6) Keyboard.dismiss()
              }}
              placeholder={placeholder}
              keyboardType="number-pad"
              inputAccessoryViewID={numericInputAccessoryViewID}
              maxLength={6}
              error={!!errorMessage}
              errorMessage={errorMessage}
              clearable={false}
              returnKeyType="done"
              onSubmitEditing={onSubmit}
              onFocus={onFocus}
              autoFocus={autoFocus}
            />
          )}
        />
        {/* 타이머 텍스트: 입력창 우측에 절대 위치로 항상 표시 (시안 매칭). 만료 시 00:00 + 인라인 에러 메시지가 input 아래 별도 표시됨 */}
        <Text variant="body-1" className="absolute right-6 top-3.5 text-primary">
          {timerText}
        </Text>
      </View>

      <Button
        variant="common"
        size="lg"
        onPress={onResend}
        className="mt-2"
      >
        재전송
      </Button>
    </StepSection>
  )
}

StepAuth.displayName = 'StepAuth'
