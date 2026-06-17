import { type UseFormReturn } from 'react-hook-form'

import { Input } from '@/shared/ui/input'

import type { Step1Data } from '../types'
import { StepSection } from './SignupStepSection'

interface StepNameProps {
  form: UseFormReturn<Step1Data>
  /**
   * 키보드 Done(엔터) 또는 부모의 명시 트리거 시 호출.
   * - SignUpPage 는 "확인" 버튼에서 호출 (기존 동작)
   * - FindIdPage 는 Input.onSubmitEditing 으로 호출 (자동 진행)
   */
  onNext: () => void
  placeholder?: string
  className?: string
  /** Input 포커스 콜백 — 부모(SignUpPage) 의 확인 버튼 활성 조건 갱신용 */
  onInputFocus?: () => void
  /** Input 블러 콜백 */
  onInputBlur?: () => void
  /** 읽기 전용 (인증 완료 후 잠금) */
  readOnly?: boolean
  /** 마운트 시 자동 포커스 */
  autoFocus?: boolean
}

/**
 * 회원가입 1단계: 이름 확인
 * - react-hook-form Controller 없이 직접 value/onChangeText 바인딩
 */
export const StepName = ({
  form,
  onNext,
  className,
  placeholder,
  onInputFocus,
  onInputBlur,
  readOnly = false,
  autoFocus = false,
}: StepNameProps) => {
  const { watch, setValue, formState } = form
  const value = watch('userName')
  const errorMessage = formState.errors.userName?.message

  return (
    <StepSection label="이름" animated={false} className={className}>
      <Input
        value={value}
        onChangeText={(text) => setValue('userName', text, { shouldValidate: true })}
        onFocus={onInputFocus}
        onBlur={onInputBlur}
        placeholder={placeholder}
        error={!!errorMessage}
        errorMessage={errorMessage}
        autoCapitalize="words"
        returnKeyType="done"
        onSubmitEditing={onNext}
        readOnly={readOnly}
        editable={!readOnly}
        autoFocus={autoFocus}
      />
    </StepSection>
  )
}

StepName.displayName = 'StepName'
