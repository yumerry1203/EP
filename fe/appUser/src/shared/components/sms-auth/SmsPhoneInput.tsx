import { Controller, type UseFormReturn } from 'react-hook-form'

import { numericInputAccessoryViewID } from '@/shared/lib/keyboard'
import { Input } from '@/shared/ui/input'

import { StepSection } from './SmsStepSection'

interface SmsPhoneInputProps {
  form: UseFormReturn<{ phoneNumber: string }>
  className?: string
  placeholder?: string
}

/**
 * SMS 인증용 휴대전화번호 입력 컴포넌트 (shared)
 * 회원가입·전화번호 변경 등 재사용 가능
 */
export const SmsPhoneInput = ({ form, className, placeholder }: SmsPhoneInputProps) => {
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
          />
        )}
      />
    </StepSection>
  )
}

SmsPhoneInput.displayName = 'SmsPhoneInput'
