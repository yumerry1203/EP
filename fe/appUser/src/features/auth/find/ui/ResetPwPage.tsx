import { zodResolver } from '@hookform/resolvers/zod'
import { Controller,useForm } from 'react-hook-form'
import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { Button } from '@/shared/ui/button'
import { FieldDescription } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { PasswordRequirements } from '@/shared/ui/password-requirements'
import { Text } from '@/shared/ui/text'

import type { ResetPwData } from '../../types'
import { resetPwSchema } from '../../validation'
import { useResetPw } from '../useResetPw'

/**
 * 비밀번호 재설정 페이지 (비밀번호 찾기 후)
 */
export const ResetPwPage = () => {
  const { mutateAsync: resetPw, isPending: isSubmitting } = useResetPw()

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<ResetPwData>({
    resolver: zodResolver(resetPwSchema),
    defaultValues: { password: '', passwordConfirm: '' },
    mode: 'onChange',
  })

  const password = watch('password')

  return (
    <BottomButtonLayout
      button={
        <Button
          size="lg"
          variant="gradient"
          className="w-full rounded-none"
          loading={isSubmitting}
          onPress={handleSubmit((data) => resetPw(data))}
        >
          비밀번호 재설정
        </Button>
      }
    >
      <View className="flex-col px-6 pt-2.5 pb-4">
        <Text variant="m-1" className="text-foreground">
          비밀번호를 재설정해 주세요
        </Text>

        <View className="flex-col gap-4 mt-2.5">
          {/* 새 비밀번호 */}
          <View className="flex-col">
            <Text variant="m-7" className="text-foreground mb-2">
              새 비밀번호
            </Text>
            <Controller
              name="password"
              control={control}
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  isPassword
                  placeholder="영문, 숫자, 특수문자 조합 8-20자리"
                  error={!!errors.password}
                  errorMessage={errors.password?.message}
                  auxiliaryBelow={(
                    <FieldDescription>
                      <PasswordRequirements password={password} className="mt-2" />
                    </FieldDescription>
                  )}
                  returnKeyType="next"
                  accessibilityLabel="새 비밀번호"
                />
              )}
            />
          </View>

          {/* 새 비밀번호 확인 */}
          <View className="flex-col">
            <Text variant="m-7" className="text-foreground mb-2">
              새 비밀번호 확인
            </Text>
            <Controller
              name="passwordConfirm"
              control={control}
              render={({ field }) => (
                <Input
                  value={field.value}
                  onChangeText={field.onChange}
                  onBlur={field.onBlur}
                  isPassword
                  placeholder="영문, 숫자, 특수문자 조합 8-20자리"
                  error={!!errors.passwordConfirm}
                  errorMessage={errors.passwordConfirm?.message}
                  auxiliaryBelow={
                    password && !errors.passwordConfirm && watch('passwordConfirm') === password
                      ? (
                          <Text variant="body-7" className="text-primary mt-2">
                            비밀번호가 일치합니다.
                          </Text>
                        )
                      : null
                  }
                  returnKeyType="done"
                  onSubmitEditing={handleSubmit((data) => resetPw(data))}
                  accessibilityLabel="새 비밀번호 확인"
                />
              )}
            />
          </View>
        </View>
      </View>
    </BottomButtonLayout>
  )
}

ResetPwPage.displayName = 'ResetPwPage'
