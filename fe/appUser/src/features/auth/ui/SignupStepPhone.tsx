import { Controller, type UseFormReturn } from 'react-hook-form'

import { numericInputAccessoryViewID } from '@/shared/lib/keyboard'
import { Input } from '@/shared/ui/input'

import type { Step3Data } from '../types'
import { StepSection } from './SignupStepSection'

interface StepPhoneProps {
  form: UseFormReturn<Step3Data>
  className?: string
  placeholder?: string
  /** 읽기 전용 (인증 완료 후 잠금) */
  readOnly?: boolean
  /** 키보드 Done(엔터) 시 호출 — 다음 step 자동 진행 */
  onSubmit?: () => void
  /** 마운트 시 자동 포커스 */
  autoFocus?: boolean
  /** 입력 필드 포커스 콜백 (포커스된 필드에 맞춰 화면 타이틀 갱신용) */
  onFocus?: () => void
}

/**
 * 회원가입 3단계: 휴대전화번호 입력
 * - 숫자 키패드 (keyboardType="phone-pad")
 * - 최대 11자리
 */
export const StepPhone = ({ form, className, placeholder, readOnly = false, onSubmit, autoFocus = false, onFocus }: StepPhoneProps) => {
  const { control, formState } = form
  const errorMessage = formState.errors.phoneNumber?.message

  return (
    <StepSection label="휴대전화번호" className={className}>
      <Controller
        name="phoneNumber"
        control={control}
        render={({ field }) => (
          <Input
            value={field.value}
            onChangeText={(text) => {
              // 숫자만 허용, 최대 11자리
              const cleaned = text.replace(/\D/g, '').slice(0, 11)
              field.onChange(cleaned)
            }}
            placeholder={placeholder}
            keyboardType="phone-pad"
            inputAccessoryViewID={numericInputAccessoryViewID}
            maxLength={11}
            error={!!errorMessage}
            errorMessage={errorMessage}
            returnKeyType="done"
            onSubmitEditing={onSubmit}
            onFocus={onFocus}
            readOnly={readOnly}
            editable={!readOnly}
            autoFocus={autoFocus}
          />
        )}
      />
    </StepSection>
  )
}

StepPhone.displayName = 'StepPhone'
