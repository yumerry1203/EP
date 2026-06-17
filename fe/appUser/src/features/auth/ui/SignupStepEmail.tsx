import { Controller,type UseFormReturn } from 'react-hook-form'

import { Input } from '@/shared/ui/input'

import type { StepEmailData } from '../types'
import { StepSection } from './SignupStepSection'

interface StepEmailProps {
  form: UseFormReturn<StepEmailData>
  className?: string
  placeholder?: string
  /** 키보드 Done(엔터) 시 호출 — 다음 step 자동 진행 */
  onSubmit?: () => void
  /** 마운트 시 자동 포커스 */
  autoFocus?: boolean
  /** 입력 필드 포커스 콜백 (포커스된 필드에 맞춰 화면 타이틀 갱신용) */
  onFocus?: () => void
}

/**
 * 비밀번호 찾기 1단계: 이메일 입력
 */
export const StepEmail = ({ form, className, placeholder, onSubmit, autoFocus = false, onFocus }: StepEmailProps) => {
  const { control, formState } = form
  const errorMessage = formState.errors.email?.message

  return (
    <StepSection label="이메일" className={className}>
      <Controller
        name="email"
        control={control}
        render={({ field }) => (
          <Input
            value={field.value}
            onChangeText={field.onChange}
            placeholder={placeholder}
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            error={!!errorMessage}
            errorMessage={errorMessage}
            returnKeyType="done"
            onSubmitEditing={onSubmit}
            onFocus={onFocus}
            autoFocus={autoFocus}
          />
        )}
      />
    </StepSection>
  )
}

StepEmail.displayName = 'StepEmail'
