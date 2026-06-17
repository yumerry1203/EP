import { zodResolver } from '@hookform/resolvers/zod'
import { subDays } from 'date-fns'
import { useEffect, useMemo } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'

import { DatePicker } from '@/shared/components/date-picker'
import { useGenderOptions } from '@/shared/hooks/useGenderOptions'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { formatDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { type UserInfoFormData, userInfoFormSchema } from '@/shared/lib/validation/auth'
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/shared/ui/accordion'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Field, FieldDescription, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputTel } from '@/shared/ui/input-tel'
import { RadioCardGroup } from '@/shared/ui/radio-card'

import { useGetMyInfo, useUpdateProfile } from '../useMypage'
import { useRequestOrgnzLeave } from '../useOrgnz'
import { usePhoneChangePopup } from '../usePhoneChangePopup'
import { useUserOrganizations } from '../useUserOrganizations'
import { PhoneChangePopup } from './PhoneChangePopup'

/**
 * 회원정보 폼 컴포넌트
 */
export const UserInfo = () => {
  const { options: genderOptions } = useGenderOptions({ valueType: 'code' })
  const updateProfileMutation = useUpdateProfile()

  const form = useForm<UserInfoFormData>({
    resolver: zodResolver(userInfoFormSchema),
    // 초기값은 getUserContext(Zustand)로 두지 않음 — getMyInfo 로드 후에만 동기화
    defaultValues: {
      userName: '',
      email: '',
      mobileNo: '',
      birthDate: undefined, // 필수 선택 (검증 시 생년월일 선택 유도)
      gender: '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors } = form.formState
  // 생년월일 선택 가능 최대 일자 — 어제까지(오늘·미래 차단). 회원가입과 동일 규칙
  const birthDateMax = useMemo(() => subDays(new Date(), 1), [])
  const { popupProps: phoneChangePopupProps, openPopup: openPhoneChangePopup } =
    usePhoneChangePopup({
      onSuccess: (mobileNo) => {
        // store 직접 mutation 제거(features→entities cross-domain 금지) — usePhoneChangePopup 의
        // ME_QUERY_KEY invalidate → useGetMe refetch 가 store 를 갱신. 폼 즉시 반영은 setValue 로 유지.
        form.setValue('mobileNo', mobileNo)
      },
    })

  const { data: myInfoData } = useGetMyInfo()
  const { organizations } = useUserOrganizations()
  const { isPending: requestOrgnzLeavePending, handleLeaveOrganization } = useRequestOrgnzLeave()

  useEffect(() => {
    if (!myInfoData) return
    form.reset({
      userName: myInfoData.userName,
      email: myInfoData.email,
      mobileNo: myInfoData.mobileNo ?? '',
      birthDate: formatDate.parseYYYYMMDD(myInfoData.birthDate),
      gender: myInfoData.gender ?? '',
    })
  }, [myInfoData, form])

  const onSubmit = (data: UserInfoFormData) =>
    updateProfileMutation.updateProfile({
      userName: data.userName,
      gender: data.gender,
      birthDate: formatDate.toYYYYMMDD(data.birthDate),
    })

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="w-full space-y-8" noValidate>
        {/* 이름 */}
        <Field>
          <FieldLabel htmlFor="userName" className="mb-2">
            이름
          </FieldLabel>
          <Input
            id="userName"
            placeholder="이름을 입력해 주세요."
            error={hasFieldError(errors.userName)}
            aria-describedby={fieldErrorId('userName', hasFieldError(errors.userName))}
            {...form.register('userName')}
          />
          <FieldError id={fieldErrorId('userName')} errors={getFieldErrors(errors.userName)} />
        </Field>

        {/* 이메일 주소(ID) */}
        <Field>
          <FieldLabel htmlFor="email" className="mb-2">
            이메일 주소(ID)
          </FieldLabel>
          <Input id="email" type="email" disabled {...form.register('email')} />
          <FieldDescription>이메일 주소(ID)는 변경이 불가합니다.</FieldDescription>
        </Field>

        {/* 휴대전화번호 */}
        <Field>
          <FieldLabel htmlFor="mobileNo" className="mb-2">
            휴대전화번호
          </FieldLabel>
          <div className="flex gap-2">
            <Controller
              name="mobileNo"
              control={form.control}
              render={({ field }) => (
                <InputTel
                  id="mobileNo"
                  className="flex-1"
                  disabled
                  value={field.value ?? ''}
                  onChange={field.onChange}
                />
              )}
            />
            <Button
              type="button"
              variant="common"
              size="lg"
              className="min-w-[132px]"
              onClick={openPhoneChangePopup}
            >
              변경
            </Button>
          </div>
        </Field>

        <PhoneChangePopup {...phoneChangePopupProps} />

        {/* 생년월일 */}
        <Controller
          name="birthDate"
          control={form.control}
          render={({ field, fieldState }) => (
            <Field>
              <FieldLabel htmlFor="birthDate" className="mb-2">
                생년월일
              </FieldLabel>
              <DatePicker
                id="birthDate"
                placeholder="생년월일을 선택해 주세요."
                value={field.value}
                onChange={(date) => field.onChange(date)}
                onBlur={field.onBlur}
                error={!!fieldState.error}
                maxDate={birthDateMax}
              />
              <FieldError errors={[fieldState.error]} />
            </Field>
          )}
        />

        {/* 성별 */}
        <Controller
          name="gender"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel id="gender-label" className="mb-2">
                성별
              </FieldLabel>
              <RadioCardGroup
                aria-labelledby="gender-label"
                items={genderOptions}
                iconWidth={24}
                iconHeight={24}
                value={field.value ?? ''}
                onChange={field.onChange}
                columns={2}
              />
            </Field>
          )}
        />

        {/* 조직관리 */}
        <Field>
          <FieldLabel className="mb-2">조직관리</FieldLabel>
          <Accordion type="single" collapsible className="w-full rounded-md border">
            <AccordionItem value="organizations" className="border-b-0">
              <AccordionTrigger className="p-6">
                <div className="flex w-full items-center justify-between pr-3">
                  <span className="text-body-4">소속조직</span>
                  <span className="text-body-8">
                    총 <span className="text-body-6 text-primary">{organizations.length}</span>건
                  </span>
                </div>
              </AccordionTrigger>
              <AccordionContent className="px-6 pb-0">
                <div className="space-y-6">
                  {organizations.map((org) => (
                    <div
                      key={org.id}
                      className="space-y-2 border-b border-input pb-6 last:border-b-0"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex flex-1 items-center gap-2">
                          <Badge variant={org.roleColor}>{org.role}</Badge>
                          <span className="text-body-4 text-gray-3">{org.affiliationName}</span>
                        </div>
                        <Button
                          type="button"
                          className={cn(
                            'text-body-8 underline underline-offset-2',
                            org.orgnzLeaveRequested && 'text-disabled-foreground'
                          )}
                          disabled={
                            org.userRole === 'R' ||
                            org.orgnzLeaveRequested ||
                            requestOrgnzLeavePending
                          }
                          onClick={() =>
                            handleLeaveOrganization({
                              orgName: org.orgnzName,
                              clientNo: org.clientNo,
                            })
                          }
                        >
                          조직 탈퇴 신청
                        </Button>
                      </div>
                      <div className="mt-2 text-body-1">{org.orgnzName}</div>
                    </div>
                  ))}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </Field>

        {/* 제출 버튼 */}
        <div className="pt-7">
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={updateProfileMutation.isPending}
          >
            {updateProfileMutation.isPending ? '저장 중...' : '수정'}
          </Button>
        </div>
      </form>
    </FormProvider>
  )
}

UserInfo.displayName = 'UserInfo'
