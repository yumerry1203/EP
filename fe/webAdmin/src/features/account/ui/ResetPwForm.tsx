import { zodResolver } from '@hookform/resolvers/zod'
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useEffect } from 'react'
import { FormProvider,useForm } from 'react-hook-form'

import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type ResetPwFormData, resetPwFormSchema } from '@/shared/lib/validation/auth'
import { PASSWORD_REQUIREMENTS } from '@/shared/lib/validation/primitives'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'
import { Button } from '@/shared/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'
import { InputPassword } from '@/shared/ui/input-password'
import { PasswordRequirements } from '@/shared/ui/password-requirements'

import { useResetPassword } from '../useResetPassword'

/**
 * 비밀번호 재설정 폼 (FindPw 인증 후 이메일·authKey를 store에서 사용)
 */
export const ResetPwForm = () => {
  const navigate = useNavigate()
  const resetPwEmail = useAccountRecoveryStore((s) => s.resetPwEmail)
  const resetPwAuthKey = useAccountRecoveryStore((s) => s.resetPwAuthKey)

  const form = useForm<ResetPwFormData>({
    resolver: zodResolver(resetPwFormSchema),
    defaultValues: { newPassword: '', confirmPassword: '' },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const onSuccess = useCallback(() => {
    form.reset()
    navigate({ to: '/' })
  }, [form, navigate])
  const { resetPassword, isPending } = useResetPassword(onSuccess)

  const { errors } = form.formState
  const newPassword = form.watch('newPassword') ?? ''
  const confirmPassword = form.watch('confirmPassword') ?? ''
  const passwordPolicyMet = PASSWORD_REQUIREMENTS.every((r) => r.check(newPassword))
  const passwordsMatch = confirmPassword.length > 0 && newPassword === confirmPassword
  const showConfirmMismatch = confirmPassword.length > 0 && !passwordsMatch
  const canSubmit = passwordPolicyMet && passwordsMatch

  useEffect(() => {
    if (resetPwEmail == null || resetPwAuthKey == null) {
      navigate({ to: '/auth/find-pw' })
    }
  }, [resetPwEmail, resetPwAuthKey, navigate])

  const onSubmit = (data: ResetPwFormData) => {
    resetPassword(data)
  }

  return (
    <div className="w-full flex flex-col justify-center items-center">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="w-[416px] mt-10 space-y-8" noValidate>
          <Field>
            <FieldLabel htmlFor="newPassword" className="mb-2">
              새 비밀번호
            </FieldLabel>
            <InputPassword
              id="newPassword"
              placeholder="영문, 숫자, 특수문자 조합 8-20자리"
              error={hasFieldError(errors.newPassword)}
              aria-invalid={hasFieldError(errors.newPassword)}
              aria-describedby={fieldErrorId('newPassword', hasFieldError(errors.newPassword))}
              {...form.register('newPassword')}
            />
            <FieldDescription>
              <PasswordRequirements password={newPassword} />
            </FieldDescription>
            <FieldError id={fieldErrorId('newPassword')} errors={getFieldErrors(errors.newPassword)} />
          </Field>

          <Field>
            <FieldLabel htmlFor="confirmPassword" className="mb-2">
              새 비밀번호 확인
            </FieldLabel>
            <InputPassword
              id="confirmPassword"
              placeholder="새 비밀번호를 다시 확인해주세요."
              error={showConfirmMismatch || hasFieldError(errors.confirmPassword)}
              aria-invalid={showConfirmMismatch || hasFieldError(errors.confirmPassword)}
              aria-describedby={fieldErrorId('confirmPassword', showConfirmMismatch || hasFieldError(errors.confirmPassword))}
              {...form.register('confirmPassword')}
            />
            <FieldError
              id={fieldErrorId('confirmPassword')}
              errors={
                showConfirmMismatch
                  ? [{ message: '비밀번호가 일치하지 않습니다.' }]
                  : getFieldErrors(errors.confirmPassword)
              }
            />
          </Field>

          <div className="pt-7">
            <Button type="submit" className="w-full" size="lg" disabled={isPending || !canSubmit}>
              비밀번호 재설정
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
ResetPwForm.displayName = 'ResetPwForm'
