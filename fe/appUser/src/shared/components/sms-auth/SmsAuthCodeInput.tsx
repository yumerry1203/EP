import { Controller, type UseFormReturn } from 'react-hook-form'
import { View } from 'react-native'

import { numericInputAccessoryViewID } from '@/shared/lib/keyboard'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Text } from '@/shared/ui/text'

import { StepSection } from './SmsStepSection'

interface SmsAuthCodeInputProps {
  form: UseFormReturn<{ authCode: string }>
  timerText: string
  onResend: () => void
  className?: string
  placeholder?: string
}

/**
 * SMS 인증번호 입력 컴포넌트 (shared)
 * 회원가입·전화번호 변경·아이디 찾기·비밀번호 찾기 등 재사용 가능
 */
export const SmsAuthCodeInput = ({
  form,
  timerText,
  onResend,
  className,
  placeholder,
}: SmsAuthCodeInputProps) => {
  const { control, formState } = form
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
                const cleaned = text.replace(/\D/g, '').slice(0, 6)
                field.onChange(cleaned)
              }}
              placeholder={placeholder}
              keyboardType="number-pad"
              inputAccessoryViewID={numericInputAccessoryViewID}
              maxLength={6}
              error={!!errorMessage}
              errorMessage={errorMessage}
              clearable={false}
              returnKeyType="done"
            />
          )}
        />
        <Text variant="body-1" className="absolute right-6 top-3.5 text-primary">
          {timerText}
        </Text>
      </View>

      <Button variant="common" size="lg" onPress={onResend} className="mt-2">
        재전송
      </Button>
    </StepSection>
  )
}

SmsAuthCodeInput.displayName = 'SmsAuthCodeInput'
