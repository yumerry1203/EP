import { zodResolver } from '@hookform/resolvers/zod'
import { useMemo, useRef } from 'react'
import { FormProvider, useForm } from 'react-hook-form'

import { MobileAuthField } from '@/entities/auth/ui/MobileAuthField'
import { useMobileAuthFieldProps } from '@/entities/auth/useMobileAuthFieldProps'
import { useMobileAuthFlow } from '@/shared/hooks/useMobileAuthFlow'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type FindPwFormData, findPwFormSchema } from '@/shared/lib/validation/auth'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

import { createFindPwSmsAdapter } from '../findPwSmsAdapter'
import { useFindPwSubmit } from '../useFindPwSubmit'

export const FindPwForm = () => {
  const form = useForm<FindPwFormData>({
    resolver: zodResolver(findPwFormSchema),
    defaultValues: { email: '', tel: '', num: '' },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })
  const { errors } = form.formState

  // email 값을 ref로 유지 (apiAdapter 클로저에서 최신값 참조)
  const emailRef = useRef('')
  const watchedEmail = form.watch('email')
  emailRef.current = watchedEmail

  const findPwSmsAdapter = useMemo(
    () => createFindPwSmsAdapter(() => emailRef.current),
    [],
  )
  const mobileAuth = useMobileAuthFlow({ apiAdapter: findPwSmsAdapter })
  const mobileAuthFieldProps = useMobileAuthFieldProps(mobileAuth, {
    form,
    phoneField: 'tel',
    codeField: 'num',
    emailField: 'email',
    phoneLabel: '휴대전화번호',
  })
  const { mobileVerified, authKey, authCodeSent } = mobileAuth

  const { handleSubmit } = useFindPwSubmit({ mobileVerified, authKey })

  return (
    <div className="w-full flex flex-col justify-center items-center">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(handleSubmit)} className="w-[416px] mt-10" noValidate>
          <Field>
            <FieldLabel htmlFor="email" className="mb-2">이메일 주소 (ID)</FieldLabel>
            <Input
              id="email"
              type="email"
              placeholder="가입 시 입력한 이메일 주소를 입력해 주세요."
              error={hasFieldError(errors.email)}
              aria-invalid={hasFieldError(errors.email)}
              aria-describedby={fieldErrorId('email', hasFieldError(errors.email))}
              {...form.register('email')}
            />
            <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
          </Field>

          <div className="flex flex-col gap-2 mt-8">
            <MobileAuthField auth={mobileAuthFieldProps} />
            <FieldError id={fieldErrorId('tel')} errors={getFieldErrors(errors.tel)} />
            {authCodeSent && <FieldError id={fieldErrorId('num')} errors={getFieldErrors(errors.num)} />}
          </div>

          <Button
            type="submit"
            className="w-full mt-[60px]"
            variant="default"
            size="lg"
            disabled={!mobileVerified || !authKey}
          >
            비밀번호 재설정
          </Button>
        </form>
      </FormProvider>
    </div>
  )
}
FindPwForm.displayName = 'FindPwForm'
