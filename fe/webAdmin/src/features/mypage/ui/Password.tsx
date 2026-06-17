import { zodResolver } from '@hookform/resolvers/zod'
import { FormProvider,useForm } from 'react-hook-form'

import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type MypagePasswordFormData, mypagePasswordFormSchema } from '@/shared/lib/validation/auth'
import { Button } from '@/shared/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'
import { InputPassword } from '@/shared/ui/input-password'
import { PasswordRequirements } from '@/shared/ui/password-requirements'

import { useChangePassword } from '../useMypage'
interface PasswordProps {
  /** 비밀번호 변경 성공 후 호출 (재로그인 유도). 라우트에서 useLogout 주입 */
  onLogout: () => void
}

/**
 * 마이페이지 비밀번호 변경 폼
 * - API: POST /mypage/updateChangePassword (Bearer, 현재/새 비번 평문, HTTPS 전송). 로그인 전 재설정(account/updateResetPassword)과 별도.
 * - 성공 시 로그아웃 유도(재로그인 정책).
 */
export const Password = ({ onLogout }: PasswordProps) => {
  const form = useForm<MypagePasswordFormData>({
    resolver: zodResolver(mypagePasswordFormSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors, isValid } = form.formState
  const watchNewPassword = form.watch('newPassword')

  const { changePassword, isPending } = useChangePassword(() => {
    form.reset()
    onLogout()
  })

  const onSubmit = (data: MypagePasswordFormData) =>
    changePassword({
      currentPassword: data.currentPassword,
      newPassword: data.newPassword,
      confirmPassword: data.confirmPassword,
    })

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-8" noValidate>
        <Field>
          <FieldLabel htmlFor="currentPassword" className="mb-2">
            현재 비밀번호
          </FieldLabel>
          <InputPassword
            id="currentPassword"
            placeholder="사용중인 비밀번호를 입력해 주세요."
            error={hasFieldError(errors.currentPassword)}
            aria-describedby={fieldErrorId('currentPassword', hasFieldError(errors.currentPassword))}
            {...form.register('currentPassword')}
          />
          <FieldError id={fieldErrorId('currentPassword')} errors={getFieldErrors(errors.currentPassword)} />
        </Field>

        <Field>
          <FieldLabel htmlFor="newPassword" className="mb-2">
            새 비밀번호
          </FieldLabel>
          <InputPassword
            id="newPassword"
            placeholder="영문, 숫자, 특수문자 조합 8-20자리"
            error={hasFieldError(errors.newPassword)}
            aria-describedby={fieldErrorId('newPassword', hasFieldError(errors.newPassword))}
            {...form.register('newPassword')}
          />
          <FieldDescription>
            <PasswordRequirements password={watchNewPassword || ''} />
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
            error={hasFieldError(errors.confirmPassword)}
            aria-describedby={fieldErrorId('confirmPassword', hasFieldError(errors.confirmPassword))}
            {...form.register('confirmPassword')}
          />
          <FieldError id={fieldErrorId('confirmPassword')} errors={getFieldErrors(errors.confirmPassword)} />
        </Field>

        <div className="pt-7">
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={!isValid || isPending}
          >
            {isPending ? '처리 중...' : '수정'}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}
Password.displayName = "Password"
