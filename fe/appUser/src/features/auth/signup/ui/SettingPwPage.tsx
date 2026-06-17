import { zodResolver } from '@hookform/resolvers/zod'
import { useState } from 'react'
import { Controller,useForm } from 'react-hook-form'
import { View } from 'react-native'

import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { ResultPopup } from '@/shared/components/result-popup'
import { Button } from '@/shared/ui/button'
import { FieldDescription } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { PasswordRequirements } from '@/shared/ui/password-requirements'
import { Text } from '@/shared/ui/text'

import { useSignupStore } from '../../signupStore'
import type { SettingPwData } from '../../types'
import { settingPwSchema } from '../../validation'
import { usePostSignupLogin,useSignUp } from '../useSignUp'

/**
 * 비밀번호 설정 페이지 (회원가입 마지막 단계)
 * - 비밀번호 입력 → [회원가입 완료] 클릭 시 가입 처리 (useSignUp)
 * - 성공 시 완료(환영) 팝업 → [시작하기] 클릭 시 자동 로그인하여 앱 진입 (usePostSignupLogin)
 */
export const SettingPwPage = () => {
  const [resultOpen, setResultOpen] = useState(false)
  const signUpMutation = useSignUp()
  const startMutation = usePostSignupLogin()
  const finalUserName = useSignupStore((s) => s.finalUserName)
  const inviteUserName = useSignupStore((s) => s.inviteUserName)

  const {
    control,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm<SettingPwData>({
    resolver: zodResolver(settingPwSchema),
    defaultValues: { password: '', passwordConfirm: '' },
    mode: 'onChange',
  })

  const password = watch('password')

  // [회원가입 완료] → 가입 처리 → 성공 시 완료(환영) 화면 노출 (기획 APP_SU_03_P 7-6)
  const onSubmit = (_data: SettingPwData) => {
    signUpMutation.mutate(password, {
      onSuccess: () => setResultOpen(true),
    })
  }

  // [시작하기] → 자동 로그인하여 앱 진입 (기획 APP_SU_03_P 8-2)
  const handleComplete = () => {
    startMutation.mutate(password)
  }

  return (
    <BottomButtonLayout
      button={
        <Button
          size="lg"
          variant="gradient"
          className="w-full rounded-none"
          loading={signUpMutation.isPending}
          onPress={handleSubmit(onSubmit)}
        >
          회원가입 완료
        </Button>
      }
    >
      <View className="flex-col px-6 pt-2.5 pb-4">
        <Text variant="m-1" className="text-foreground">
          비밀번호를 설정해 주세요
        </Text>

        <View className="flex-col gap-4 mt-2.5">
          {/* 비밀번호 */}
          <View className="flex-col">
            <Text variant="m-7" className="text-foreground mb-2">
              비밀번호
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
                      <PasswordRequirements password={password} />
                    </FieldDescription>
                  )}
                  returnKeyType="next"
                  accessibilityLabel="비밀번호"
                />
              )}
            />
          </View>

          {/* 비밀번호 확인 */}
          <View className="flex-col">
            <Text variant="m-7" className="text-foreground mb-2">
              비밀번호 확인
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
                  onSubmitEditing={handleSubmit(onSubmit)}
                  accessibilityLabel="비밀번호 확인"
                />
              )}
            />
          </View>
        </View>
      </View>

      {/* 가입 완료 팝업 */}
      <ResultPopup
        open={resultOpen}
        onOpenChange={setResultOpen}
        onConfirm={handleComplete}
        variant="signup"
        userName={finalUserName ?? inviteUserName ?? ''}
      />
    </BottomButtonLayout>
  )
}

SettingPwPage.displayName = 'SettingPwPage'
