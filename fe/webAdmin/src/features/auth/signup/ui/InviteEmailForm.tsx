import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { Controller, FormProvider,useForm } from 'react-hook-form'

import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { type InviteEmailFormData, inviteEmailFormSchema } from '@/shared/lib/validation/auth'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'

import { useSignupStore } from '../../signupStore'
import { useGetInviteInfo } from '../useGetInviteInfo'

/**
 * 초대 정보 확인 폼 컴포넌트
 * - 회사 영문명 + 초대 이메일 입력 → POST /invite/getInviteInfo 호출
 * - 성공 시 응답을 store에 저장 → /auth/sign-up 으로 이동 (다음 페이지에서 auto-fill)
 * - 회사 영문명은 응답에 없으므로 별도 store 필드(inviteClientNameEnglish)에 저장하여 재진입 시 복원
 */
export const InviteEmailForm = () => {
  const navigate = useNavigate()
  const { getInfo } = useGetInviteInfo()
  const setInviteInfo = useSignupStore((s) => s.setInviteInfo)
  const setInviteClientNameEnglish = useSignupStore((s) => s.setInviteClientNameEnglish)
  const inviteInfo = useSignupStore((s) => s.inviteInfo)
  const inviteClientNameEnglish = useSignupStore((s) => s.inviteClientNameEnglish)

  const form = useForm<InviteEmailFormData>({
    resolver: zodResolver(inviteEmailFormSchema),
    defaultValues: {
      clientNameEnglish: inviteClientNameEnglish ?? '',
      email: inviteInfo?.inviteEmail ?? '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors, isValid, isSubmitting } = form.formState

  const onSubmit = async (data: InviteEmailFormData) => {
    const info = await getInfo(data.clientNameEnglish, data.email)
    if (!info) return // 에러 처리는 useGetInviteInfo에서 담당

    setInviteClientNameEnglish(data.clientNameEnglish)
    setInviteInfo(info)
    navigate({ to: '/auth/sign-up' })
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        <Field>
          <FieldLabel htmlFor="clientNameEnglish" className="mb-2">회사 상호(영문, 숫자)</FieldLabel>
          <Controller
            name="clientNameEnglish"
            control={form.control}
            render={({ field }) => (
              <Input
                {...field}
                id="clientNameEnglish"
                type="text"
                placeholder="영문 소문자와 숫자만 입력 가능합니다."
                error={hasFieldError(errors.clientNameEnglish)}
                aria-invalid={hasFieldError(errors.clientNameEnglish)}
                aria-describedby={fieldErrorId('clientNameEnglish', hasFieldError(errors.clientNameEnglish))}
                value={field.value ?? ''}
                onChange={(e) => field.onChange(e.target.value.toLowerCase())}
              />
            )}
          />
          <FieldError id={fieldErrorId('clientNameEnglish')} errors={getFieldErrors(errors.clientNameEnglish)} />
        </Field>

        <Field>
          <FieldLabel htmlFor="email" className="mb-2 mt-8">이메일 주소(ID)</FieldLabel>
          <Input
            id="email"
            type="email"
            placeholder="초대 받은 이메일 주소를 입력해 주세요."
            error={hasFieldError(errors.email)}
            aria-invalid={hasFieldError(errors.email)}
            aria-describedby={fieldErrorId('email', hasFieldError(errors.email))}
            {...form.register('email')}
          />
          <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
        </Field>

        <Button
          type="submit"
          className="w-full mt-[60px]"
          variant="default"
          size="lg"
          disabled={!isValid || isSubmitting}
        >
          다음
        </Button>

        <div className="flex justify-center gap-3 text-body-5 text-gray-3 mt-10">
          이미 계정이 있으신가요?
          <Link to="/" className="text-body-4 text-gray-4 underline underline-offset-2">
            로그인
          </Link>
        </div>
      </form>
    </FormProvider>
  )
}
InviteEmailForm.displayName = "InviteEmailForm"
