import { zodResolver } from '@hookform/resolvers/zod'
import { AUTH_TYPE_SIGNUP } from '@repo/api/mobile-auth'
import type { SignupTermsItem } from '@repo/api/signup'
import { useNavigate } from '@tanstack/react-router'
import { subDays } from 'date-fns'
import { useMemo, useState } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'

import { MobileAuthField } from '@/entities/auth/ui/MobileAuthField'
import { useMobileAuthFieldProps } from '@/entities/auth/useMobileAuthFieldProps'
import { getTermsContentOverrideHtml } from '@/entities/terms/termsContentOverride'
import { TermsAgreeItemCard } from '@/entities/terms/ui/TermsAgreeItemCard'
import { TermsDetailPopup } from '@/entities/terms/ui/TermsDetailPopup'
import { useGetSignupTermsList } from '@/entities/terms/useGetSignupTermsList'
import { DatePicker } from '@/shared/components/date-picker'
import { env } from '@/shared/config/env'
import { useGuestGenderOptions } from '@/shared/hooks/useGenderOptions'
import { useMobileAuthFlow } from '@/shared/hooks/useMobileAuthFlow'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { formatDate } from '@/shared/lib/format'
import { type SignUpFormDataZ, signUpFormSchema } from '@/shared/lib/validation/auth'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputPassword } from '@/shared/ui/input-password'
import { PasswordRequirements } from '@/shared/ui/password-requirements'
import { RadioCardGroup } from '@/shared/ui/radio-card'

import { useSignupStore } from '../../signupStore'
import { useSignupSubmit } from '../useSignupSubmit'

/**
 * 회원가입 폼 컴포넌트
 * FSD 원칙: features/ui는 비즈니스 로직 포함
 */
export const SignUpForm = () => {
  const { options: genderOptions } = useGuestGenderOptions({
    valueType: 'code',
    iconClassName: 'w-32 h-32',
  })
  const navigate = useNavigate()
  const { submit, isPending } = useSignupSubmit()
  const businessInfo = useSignupStore((s) => s.businessInfo)
  const inviteInfo = useSignupStore((s) => s.inviteInfo)
  const { data: termsData } = useGetSignupTermsList()

  const form = useForm<SignUpFormDataZ>({
    resolver: zodResolver(signUpFormSchema),
    defaultValues: {
      phoneNumber: '',
      authCode: '',
      userName: inviteInfo?.inviteName ?? '',
      email: inviteInfo?.inviteEmail ?? '',
      password: '',
      confirmPassword: '',
      termsAll: false,
      termsAgreeList: [],
      bizRegNo: businessInfo?.bizRegNo,
      clientName: businessInfo?.companyName,
      repTelNo: businessInfo?.representativeTelephoneNumber,
      zipCode: businessInfo?.zipCode,
      addr: businessInfo?.address,
      addrDetail: businessInfo?.addressDetail,
      birthDate: undefined, // 필수 선택 (검증 시 생년월일 선택 유도)
      gender: undefined, // 필수 선택 (검증 시 성별 선택 유도)
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors, isValid } = form.formState
  const password = useWatch({ control: form.control, name: 'password' })
  // 생년월일 선택 가능 최대 일자 — 어제까지(오늘·미래 차단). 렌더마다 새 Date 생성 방지
  const birthDateMax = useMemo(() => subDays(new Date(), 1), [])
  const selectedTermsNos = useWatch({ control: form.control, name: 'termsAgreeList' }) ?? []
  const termsList = useMemo(() => termsData?.termsList ?? [], [termsData?.termsList])
  const requiredTermsNos = useMemo(
    () => termsList.filter((term) => term.requiredYn === 'Y').map((term) => term.termsNo),
    [termsList]
  )
  // 약관 전문 HTML(raw): FE 보유본(termsCode 매칭) 우선, 없으면 서버 content 폴백.
  // sanitize 는 전문보기 팝업의 TermsContent 가 담당. (서버가 새 전문을 내려주면 오버레이는 자동으로 비활성)
  const termsHtmlByTermsNo = useMemo(() => {
    const map = new Map<number, string>()
    for (const term of termsList) {
      const html =
        getTermsContentOverrideHtml(term.termsCode) ??
        (term.contentYn === 'Y' ? term.content : undefined)
      if (html?.trim()) map.set(term.termsNo, html)
    }
    return map
  }, [termsList])

  const allChecked = termsList.length > 0 && selectedTermsNos.length === termsList.length
  const allRequiredChecked =
    requiredTermsNos.length === 0 ||
    requiredTermsNos.every((termsNo) => selectedTermsNos.includes(termsNo))

  const [detailTerm, setDetailTerm] = useState<SignupTermsItem | null>(null)

  const mobileAuth = useMobileAuthFlow({ authType: AUTH_TYPE_SIGNUP })
  const mobileAuthFieldProps = useMobileAuthFieldProps(mobileAuth, {
    form,
    phoneField: 'phoneNumber',
    codeField: 'authCode',
    phoneLabel: '휴대전화번호',
  })
  const { authKey, mobileVerified, authCodeSent } = mobileAuth

  const isInviteFlow = !!inviteInfo

  /**
   * 이전 버튼 플로우
   * - 초대 수락: sign-up-choice → invite-email → sign-up. inviteInfo 있음(API 성공 시에만 set, invite 플로우 확정 마커) → invite-email로 복귀.
   * - 서비스 신청: sign-up-choice → business-info → sign-up. businessInfo 있음 → business-info로 복귀.
   * - 그 외: sign-up-choice로 복귀.
   * 우선순위: 두 store가 모두 있는 경우(이전 시도 잔존 등)에도 현재 플로우인 invite가 우선.
   */
  const handleGoBack = () => {
    if (isInviteFlow) {
      navigate({ to: '/auth/invite-email' })
    } else if (businessInfo != null) {
      navigate({ to: '/auth/business-info' })
    } else {
      navigate({ to: '/auth/sign-up-choice' })
    }
  }

  // 약관 전체 동의
  const handleTermsAll = (checked: boolean | string) => {
    const isChecked = checked === true
    form.setValue('termsAll', isChecked)
    form.setValue('termsAgreeList', isChecked ? termsList.map((term) => term.termsNo) : [], {
      shouldValidate: true,
    })
  }

  const handleTermItem = (termsNo: number, checked: boolean | string) => {
    const isChecked = checked === true
    const current = form.getValues('termsAgreeList') ?? []
    const next = isChecked
      ? Array.from(new Set([...current, termsNo]))
      : current.filter((no) => no !== termsNo)

    form.setValue('termsAgreeList', next, { shouldValidate: true })
    form.setValue('termsAll', termsList.length > 0 && next.length === termsList.length)
  }

  // 폼 제출 (비즈니스 로직은 useSignupSubmit에서 처리)
  const onSubmit = async (data: SignUpFormDataZ) => {
    const hasAllRequiredTerms = requiredTermsNos.every((termsNo) =>
      data.termsAgreeList.includes(termsNo)
    )
    if (!hasAllRequiredTerms) {
      form.setError('termsAgreeList', { type: 'manual', message: '필수 약관에 모두 동의해주세요.' })
      return
    }

    const termsAgreeList = termsList
      .filter((term) => data.termsAgreeList.includes(term.termsNo))
      .map((term) => ({ termsNo: term.termsNo, version: term.version }))

    await submit({
      phoneNumber: data.phoneNumber,
      userName: data.userName,
      email: data.email,
      password: data.password,
      gender: data.gender,
      birthDate: formatDate.toYYYYMMDD(data.birthDate),
      termsAgreeList,
      authKey,
      mobileVerified,
    })
  }

  return (
    <div className="mt-10 w-full">
      <FormProvider {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
          {/* 모바일 인증 */}
          <div className="space-y-8">
            <div>
              <Field>
                <FieldLabel htmlFor="userName" className="mb-[3px]">
                  이름
                </FieldLabel>
                <Input
                  id="userName"
                  type="text"
                  placeholder="이름을 입력해 주세요. (2-15자)"
                  error={hasFieldError(errors.userName)}
                  aria-describedby={fieldErrorId('userName', hasFieldError(errors.userName))}
                  {...form.register('userName')}
                />
                <FieldError
                  id={fieldErrorId('userName')}
                  errors={getFieldErrors(errors.userName)}
                />
              </Field>
              {!isInviteFlow && (
                <p className="mt-2 text-body-5 text-gray-2">
                  가입 시 대표로 설정되며, 이후 권한 위임이 가능합니다.
                </p>
              )}
            </div>

            <Field>
              <FieldLabel htmlFor="email" className="mb-2">
                이메일 주소(ID)
              </FieldLabel>
              <Input
                id="email"
                type="email"
                placeholder="이메일 주소를 입력해 주세요."
                disabled={isInviteFlow}
                error={hasFieldError(errors.email)}
                aria-describedby={fieldErrorId('email', hasFieldError(errors.email))}
                {...form.register('email')}
              />
              <FieldError id={fieldErrorId('email')} errors={getFieldErrors(errors.email)} />
            </Field>

            <div className="space-y-2">
              <MobileAuthField auth={mobileAuthFieldProps} />
              <FieldError
                id={fieldErrorId('phoneNumber')}
                errors={getFieldErrors(errors.phoneNumber)}
              />
              {authCodeSent && (
                <FieldError
                  id={fieldErrorId('authCode')}
                  errors={getFieldErrors(errors.authCode)}
                />
              )}
            </div>
          </div>

          <div className="mt-10 space-y-4">
            <Field>
              <FieldLabel htmlFor="password" className="mb-2">
                비밀번호
              </FieldLabel>
              <InputPassword
                id="password"
                placeholder="영문,숫자,특수문자 조합 8-20자리"
                autoComplete="new-password"
                error={hasFieldError(errors.password)}
                aria-describedby={fieldErrorId('password', hasFieldError(errors.password))}
                {...form.register('password')}
              />
              <PasswordRequirements password={password || ''} className="mt-2" />
              <FieldError id={fieldErrorId('password')} errors={getFieldErrors(errors.password)} />
            </Field>

            <Field>
              <FieldLabel htmlFor="confirmPassword" className="mb-2">
                비밀번호 확인
              </FieldLabel>
              <InputPassword
                id="confirmPassword"
                placeholder="비밀번호를 다시 확인해주세요."
                autoComplete="new-password"
                error={hasFieldError(errors.confirmPassword)}
                aria-describedby={fieldErrorId(
                  'confirmPassword',
                  hasFieldError(errors.confirmPassword)
                )}
                {...form.register('confirmPassword')}
              />
              <FieldError
                id={fieldErrorId('confirmPassword')}
                errors={getFieldErrors(errors.confirmPassword)}
              />
            </Field>
          </div>

          <div className="mt-8 space-y-4">
            <Controller
              name="birthDate"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel htmlFor="birthDate" className="mb-2">
                    생년월일
                  </FieldLabel>
                  <DatePicker
                    placeholder="생년월일을 선택해 주세요."
                    value={field.value}
                    onChange={(date) => field.onChange(date)}
                    onBlur={field.onBlur}
                    error={hasFieldError(errors.birthDate)}
                    maxDate={birthDateMax}
                  />
                  <FieldError
                    id={fieldErrorId('birthDate')}
                    errors={getFieldErrors(errors.birthDate)}
                  />
                </Field>
              )}
            />
          </div>

          <div className="mt-8 space-y-4">
            <Controller
              name="gender"
              control={form.control}
              render={({ field }) => (
                <Field>
                  <FieldLabel className="mb-2">성별</FieldLabel>
                  <RadioCardGroup
                    items={genderOptions}
                    value={field.value ?? ''}
                    onChange={(value) => field.onChange(value)}
                    columns={2}
                  />
                  <FieldError id={fieldErrorId('gender')} errors={getFieldErrors(errors.gender)} />
                </Field>
              )}
            />
          </div>

          <div className="mt-8 space-y-4">
            <h2 className="text-body-1">약관 동의</h2>
            <div>
              <Controller
                name="termsAll"
                control={form.control}
                render={({ field }) => (
                  <Field>
                    <div className="mt-2 flex h-14 items-center gap-3 rounded-md bg-disabled px-6">
                      <Checkbox
                        id="termsAll"
                        checked={allChecked || field.value}
                        onCheckedChange={handleTermsAll}
                      />
                      <FieldLabel htmlFor="termsAll" className="text-body-5">
                        전체 동의합니다.
                      </FieldLabel>
                    </div>
                  </Field>
                )}
              />

              <div className="mt-6 flex flex-col gap-6 px-6">
                {termsList.map((term) => (
                  <TermsAgreeItemCard
                    key={term.termsNo}
                    id={`terms-${term.termsNo}`}
                    label={term.termsTitle}
                    hasContent={termsHtmlByTermsNo.has(term.termsNo)}
                    checked={selectedTermsNos.includes(term.termsNo)}
                    onCheckedChange={(checked) => handleTermItem(term.termsNo, checked)}
                    onViewContent={() => setDetailTerm(term)}
                  />
                ))}
              </div>
              <FieldError errors={getFieldErrors(errors.termsAgreeList)} />
            </div>
          </div>

          <TermsDetailPopup
            open={detailTerm !== null}
            onClose={() => setDetailTerm(null)}
            title={detailTerm?.termsName ?? ''}
            contentHtml={detailTerm ? (termsHtmlByTermsNo.get(detailTerm.termsNo) ?? '') : ''}
            onAgree={() => {
              if (detailTerm && !selectedTermsNos.includes(detailTerm.termsNo)) {
                handleTermItem(detailTerm.termsNo, true)
              }
            }}
          />

          {/* 제출 버튼 */}
          <div className="mt-12 flex gap-4">
            <Button
              type="button"
              className="min-w-[120px]"
              variant="common"
              size="lg"
              disabled={isPending}
              onClick={handleGoBack}
            >
              이전
            </Button>
            {/* PROD에서만 인증완료 필수. 전 환경 필수 시 (import.meta.env.PROD &&) 제거 */}
            <Button
              type="submit"
              className="w-full"
              variant="default"
              size="lg"
              disabled={
                isPending || !isValid || (env.PROD && !mobileVerified) || !allRequiredChecked
              }
            >
              {isPending ? '가입 중...' : '회원가입'}
            </Button>
          </div>
        </form>
      </FormProvider>
    </div>
  )
}
SignUpForm.displayName = 'SignUpForm'
