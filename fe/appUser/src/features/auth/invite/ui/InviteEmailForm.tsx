import { zodResolver } from '@hookform/resolvers/zod'
import { useRef } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { TextInput, View } from 'react-native'

import { useSignupStore } from '@/features/auth/signupStore'
import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Text } from '@/shared/ui/text'

import type { InviteEmailFormData } from '../../types'
import { inviteEmailSchema } from '../../validation'
import { useInviteEmailVerify } from '../useInviteEmailVerify'

export interface InviteEmailFormProps {
  /** 기본 이메일 값 */
  defaultEmail?: string
}

/**
 * 초대 이메일 인증 폼
 * - 회사 상호(영문,숫자) + 이메일 입력 → useInviteEmailVerify 훅으로 검증 → 회원가입 플로우로 이동
 */
export const InviteEmailForm = ({
  defaultEmail = '',
}: InviteEmailFormProps) => {
  const { mutateAsync: verifyEmail, isPending: isVerifying } = useInviteEmailVerify()

  const storedEmail = useSignupStore((s) => s.inviteEmail)
  const storedClientNameEnglish = useSignupStore((s) => s.clientNameEnglish)
  const effectiveDefault = defaultEmail || storedEmail || ''

  const emailInputRef = useRef<TextInput>(null)

  const {
    control,
    handleSubmit,
    formState: { errors, isValid, isSubmitting: isFormSubmitting },
  } = useForm<InviteEmailFormData>({
    resolver: zodResolver(inviteEmailSchema),
    defaultValues: {
      clientNameEnglish: storedClientNameEnglish ?? '',
      email: effectiveDefault,
    },
    mode: 'onChange',
  })

  const clientNameEnglishError = errors.clientNameEnglish?.message
  const emailError = errors.email?.message
  const isSubmitting = isFormSubmitting || isVerifying

  const onSubmit = (data: InviteEmailFormData) => verifyEmail(data)

  return (
    <BottomButtonLayout
      button={
        <Button
          size="lg"
          variant="gradient"
          className="w-full rounded-none"
          disabled={!isValid || isSubmitting}
          loading={isSubmitting}
          onPress={handleSubmit(onSubmit)}
        >
          {isSubmitting ? '인증 중…' : '인증하기'}
        </Button>
      }
    >
      <View className="px-6 pt-10 pb-4">
        <Text variant="m-1" className="text-foreground">
          {'초대 받은 정보를\n입력해 주세요'}
        </Text>

        <View className="mt-10 gap-10">
          {/* 회사 상호(영문,숫자) */}
          <View>
            <Text variant="body-3" className="text-foreground mb-3">
              회사 상호(영문,숫자)
            </Text>
            <Controller
              name="clientNameEnglish"
              control={control}
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChangeText={(text) => field.onChange(text.toLowerCase())}
                  onBlur={field.onBlur}
                  placeholder="영문, 숫자만 입력 가능해요."
                  autoCapitalize="none"
                  autoCorrect={false}
                  error={!!clientNameEnglishError}
                  errorMessage={clientNameEnglishError}
                  returnKeyType="next"
                  onSubmitEditing={() => emailInputRef.current?.focus()}
                  accessibilityLabel="회사 상호"
                />
              )}
            />
          </View>

          {/* 이메일 주소 */}
          <View>
            <Text variant="body-3" className="text-foreground mb-3">
              이메일 주소
            </Text>
            <Controller
              name="email"
              control={control}
              render={({ field }) => (
                <Input
                  ref={emailInputRef}
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  placeholder="이메일 주소를 입력해 주세요."
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoComplete="email"
                  error={!!emailError}
                  errorMessage={emailError}
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit(onSubmit)}
                  accessibilityLabel="초대 이메일"
                />
              )}
            />
          </View>
        </View>
      </View>
    </BottomButtonLayout>
  )
}

InviteEmailForm.displayName = 'InviteEmailForm'
