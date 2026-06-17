import { zodResolver } from '@hookform/resolvers/zod'
import { Link } from '@tanstack/react-router'
import { useCallback } from 'react'
import { FormProvider,useForm } from 'react-hook-form'

import { getSavedEmail } from '@/shared/lib/auth/storage'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type LoginFormData, loginFormSchema } from '@/shared/lib/validation/auth'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputPassword } from '@/shared/ui/input-password'

import { useLogin } from '../useLogin'

/**
 * 로그인 폼 컴포넌트
 * FSD 원칙: features/ui는 비즈니스 로직을 포함
 * - 로그인 훅(useLogin)을 내부에서 직접 사용
 * - 검증: app과 동일하게 Zod + zodResolver 사용
 */
export const LoginForm = () => {
  const { handleLogin, isPending } = useLogin()

  const savedEmail = getSavedEmail()
  const form = useForm<LoginFormData>({
    resolver: zodResolver(loginFormSchema),
    defaultValues: {
      email: savedEmail,
      password: '',
      rememberEmail: !!savedEmail,
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors } = form.formState

  const onSubmit = useCallback(
    (data: LoginFormData) =>
      handleLogin({
        email: data.email,
        password: data.password,
        rememberMe: data.rememberEmail,
      }),
    [handleLogin]
  )

  return (
    <div className="w-full flex flex-col justify-center items-center">
        <FormProvider {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="w-[448px] max-w-full px-4 mt-12" noValidate>
            {/* Email */}
            <Field>
              <div className="flex items-center gap-2">
                <FieldLabel htmlFor="email" className="mb-2">이메일</FieldLabel>
              </div>
              <Input
                id="email"
                type="email"
                placeholder="이메일 주소를 입력해 주세요."
                autoComplete="email"
                disabled={isPending}
                error={hasFieldError(errors.email)}
                aria-invalid={hasFieldError(errors.email)}
                aria-describedby={fieldErrorId('email', hasFieldError(errors.email))}
                {...form.register('email')}
              />
              <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
            </Field>

            {/* Password */}
            <Field>
              <FieldLabel htmlFor="password" className="mb-2 mt-6">비밀번호</FieldLabel>
              <InputPassword
                id="password"
                placeholder="비밀번호를 입력해 주세요."
                autoComplete="current-password"
                disabled={isPending}
                error={hasFieldError(errors.password)}
                aria-invalid={hasFieldError(errors.password)}
                aria-describedby={fieldErrorId('password', hasFieldError(errors.password))}
                {...form.register('password')}
              />
              <FieldError id={fieldErrorId('password')} errors={getFieldErrors(errors.password)} />
            </Field>

            {/* Checkbox - 아이디 기억하기 */}
            <div className="flex justify-between mt-4">
              <Field>
                <div className="flex flex-1 items-center align-middle gap-2">
                  <Checkbox
                    id="rememberEmail"
                    aria-label="아이디 기억하기"
                    checked={form.watch('rememberEmail')}
                    onCheckedChange={(checked) => form.setValue('rememberEmail', !!checked)}
                  />
                  <FieldLabel className="text-body-4 text-gray-3 cursor-pointer" htmlFor="rememberEmail">
                    아이디 기억하기
                  </FieldLabel>
                </div>
              </Field>          
              <div className="flex justify-between items-center text-gray-2 text-body-4 min-w-[173px]">
                <Link to="/auth/find-pw">
                  비밀번호 찾기
                </Link>
                <div className="mx-4 w-[1px] h-[12px] bg-input"></div>
                <Link to="/auth/find-id">
                  아이디 찾기
                </Link>
              </div>
            </div>            

            <Button
              type="submit"
              className="w-full mt-10"
              variant="default"
              size="lg"
              disabled={isPending}
            >
              {isPending ? '로그인 중...' : '로그인'}
            </Button>

            <div className="flex justify-center gap-4 text-body-5 text-gray-2 mt-10">
              아직 계정이 없으신가요?
              <Link to="/auth/sign-up-choice" className="text-body-4 text-gray-4 underline underline-offset-2">
                회원가입하기
              </Link>
            </div>
          </form>
        </FormProvider> 
    </div>
  )
}
LoginForm.displayName = "LoginForm"

