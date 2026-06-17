import { zodResolver } from '@hookform/resolvers/zod'
import { BIZ_ERROR_CODES } from '@repo/api'
import type { EmailInfo } from '@repo/api/account'
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useMemo, useRef } from 'react'
import { FormProvider,useForm } from 'react-hook-form'

import { MobileAuthField } from '@/entities/auth/ui/MobileAuthField'
import { useMobileAuthFieldProps } from '@/entities/auth/useMobileAuthFieldProps'
import { useMobileAuthFlow } from '@/shared/hooks/useMobileAuthFlow'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type FindIdFormData, findIdFormSchema } from '@/shared/lib/validation/auth'
import { getPhoneDigits } from '@/shared/lib/validation/primitives'
import { useAccountRecoveryStore } from '@/shared/stores/accountRecoveryStore'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

import { createFindIdSmsAdapter } from '../findIdSmsAdapter'
import { useFindId } from '../useFindId'
export const FindIdForm = () => {
  const navigate = useNavigate()
  const setFoundEmails = useAccountRecoveryStore((s) => s.setFoundEmails)
  const clear = useAccountRecoveryStore((s) => s.clear)

  const form = useForm<FindIdFormData>({
    resolver: zodResolver(findIdFormSchema),
    defaultValues: { name: '', tel: '', num: '' },
    mode: 'onBlur',
  })
  const { errors } = form.formState

  // name 값을 ref로 유지 (apiAdapter 클로저에서 최신값 참조)
  const nameRef = useRef('')
  const watchedName = form.watch('name')
  nameRef.current = watchedName

  const findIdSmsAdapter = useMemo(
    () => createFindIdSmsAdapter(() => nameRef.current),
    []
  )
  const mobileAuth = useMobileAuthFlow({ apiAdapter: findIdSmsAdapter })
  const mobileAuthFieldProps = useMobileAuthFieldProps(mobileAuth, {
    form,
    phoneField: 'tel',
    codeField: 'num',
    phoneLabel: '휴대전화번호',
  })
  const { mobileVerified, authKey, authCodeSent, reset: resetMobileAuth } = mobileAuth

  const onSuccess = useCallback(
    (emailInfoList: EmailInfo[]) => {
      clear()
      setFoundEmails(emailInfoList)
      navigate({ to: '/auth/select-id' })
    },
    [clear, setFoundEmails, navigate]
  )
  const onError = useCallback(
    (code?: number | string) => {
      if (
        code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND ||
        code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND_BY_NAME
      ) {
        form.reset({ name: '', tel: '', num: '' })
        resetMobileAuth()
      }
    },
    [form, resetMobileAuth]
  )
  const { findId, isPending } = useFindId({ onSuccess, onError })

  const onSubmit = (data: FindIdFormData) => {
    if (!mobileVerified || !authKey) return
    const phoneNumberOnly = getPhoneDigits(data.tel)
    findId({ name: data.name, phoneNumber: phoneNumberOnly, authKey })
  }

  return (
    <div className="w-full flex flex-col justify-center items-center">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} className="w-[416px] mt-10" noValidate>
          <Field>
            <FieldLabel htmlFor="name" className="mb-2">이름</FieldLabel>
            <Input
              id="name"
              type="text"
              placeholder="가입 시 입력한 이름을 입력해 주세요."
              error={hasFieldError(errors.name)}
              aria-invalid={hasFieldError(errors.name)}
              aria-describedby={fieldErrorId('name', hasFieldError(errors.name))}
              {...form.register('name')}
            />
            <FieldError id={fieldErrorId('name')} errors={getFieldErrors(errors.name)} />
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
            disabled={!mobileVerified || !authKey || isPending}
          >
            다음
          </Button>
        </form>
      </FormProvider>
    </div>
  )
}
FindIdForm.displayName = 'FindIdForm'
