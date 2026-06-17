import { zodResolver } from '@hookform/resolvers/zod'
import { Link, useNavigate } from '@tanstack/react-router'
import { useMemo } from 'react'
import { Controller, FormProvider, useForm, useWatch } from 'react-hook-form'

import { DatePicker } from '@/shared/components/date-picker'
import { GooglePlaceInput } from '@/shared/components/GooglePlaceInput'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { formatDate, formatPhone } from '@/shared/lib/format'
import {
  type BusinessInfoFormDataZ,
  businessInfoFormSchema,
  isBusinessInfoFormReady,
} from '@/shared/lib/validation/company'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputNumber } from '@/shared/ui/input-number'
import { InputTel } from '@/shared/ui/input-tel'

import { useSignupStore } from '../../signupStore'
import { useVerifyBizAuth } from '../useVerifyBizAuth'

/**
 * 사업자 정보 입력 폼 컴포넌트
 * FSD 원칙: features/ui는 비즈니스 로직 포함
 *
 * 주소: `GooglePlaceInput` 인라인 자동완성 (한국 한정, 지도 미리보기 비활성).
 *   사용자가 자동완성에서 선택하면 `addr` 필드에 description 텍스트가 반영되고,
 *   `onAddressResolved` 콜백으로 Google Places `address_components.postal_code` 가 hidden `zipCode` 필드에 silent set 된다.
 *   서버 `signup/insertClient` 가 `zipCode` 5~6자리를 필수로 요구. 응답에 postal_code 가 없으면 빈 문자열 → 서버 거절(별도 UX 처리 필요 시 차후 보강).
 */
export const BusinessInfoForm = () => {
  const navigate = useNavigate()
  const { verifyBiz } = useVerifyBizAuth()
  const { setBusinessInfo, businessInfo, reset: resetSignupStore } = useSignupStore()

  const form = useForm<BusinessInfoFormDataZ>({
    resolver: zodResolver(businessInfoFormSchema),
    defaultValues: {
      bizRegNo: businessInfo?.bizRegNo || '',
      companyName: businessInfo?.companyName || '',
      clientNameEnglish: businessInfo?.clientNameEnglish || '',
      repName: businessInfo?.repName || '',
      startDate: formatDate.parseYYYYMMDD(businessInfo?.startDate),
      repTelNo: businessInfo?.representativeTelephoneNumber || '',
      zipCode: businessInfo?.zipCode || '',
      addr: businessInfo?.address || '',
      addrDetail: businessInfo?.addressDetail || '',
      // 뒤로가기로 돌아온 경우(store에 address 보존) 이전에 자동완성으로 채워진 값이므로 검증된 것으로 간주.
      addrPlaceId: businessInfo?.address ? 'SERVER_RESTORED' : '',
    },
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  const { errors } = form.formState
  const startDateMax = useMemo(() => new Date(), [])

  // [다음] 버튼: 필수 필드(bizRegNo 10자리, 상호, 대표자, 개업일자, 대표연락처, 주소(자동완성 선택)) 입력 시 활성화
  const watched = useWatch({
    control: form.control,
    name: [
      'bizRegNo',
      'companyName',
      'clientNameEnglish',
      'repName',
      'repTelNo',
      'addr',
      'addrPlaceId',
      'startDate',
    ],
  })
  const [
    bizRegNo,
    companyName,
    clientNameEnglish,
    repName,
    repTelNo,
    addr,
    addrPlaceId,
    startDate,
  ] = watched
  const isNextEnabled = isBusinessInfoFormReady({
    bizRegNo,
    companyName,
    clientNameEnglish,
    repName,
    repTelNo,
    addr,
    addrPlaceId,
    startDate,
  })

  // 폼 제출: verifyBizAuth로 사업자 진위확인 → bizAuthKey 획득 후 다음 단계로
  const onSubmit = async (data: BusinessInfoFormDataZ) => {
    const bizAuthKey = await verifyBiz(
      data.bizRegNo,
      data.repName,
      formatDate.toYYYYMMDD(data.startDate),
      data.clientNameEnglish
    )
    if (!bizAuthKey) return // 실패 시 alert는 MutationCache.onError 전역 핸들러

    setBusinessInfo({
      bizAuthKey,
      bizRegNo: data.bizRegNo,
      companyName: data.companyName,
      clientNameEnglish: data.clientNameEnglish,
      repName: data.repName,
      startDate: formatDate.toYYYYMMDD(data.startDate),
      representativeTelephoneNumber: formatPhone.unformat(data.repTelNo),
      zipCode: data.zipCode,
      address: data.addr,
      addressDetail: data.addrDetail,
    })
    navigate({ to: '/auth/sign-up' })
  }

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} noValidate>
        {/* 사업자등록번호 */}
        <Field>
          <FieldLabel htmlFor="bizRegNo" className="mb-2">
            사업자등록번호
          </FieldLabel>
          <div className="flex justify-between gap-2">
            <Controller
              name="bizRegNo"
              control={form.control}
              render={({ field }) => (
                <InputNumber
                  {...field}
                  id="bizRegNo"
                  placeholder="숫자만 입력해 주세요."
                  maxLength={10}
                  error={hasFieldError(errors.bizRegNo)}
                  aria-describedby={fieldErrorId('bizRegNo', hasFieldError(errors.bizRegNo))}
                  className="flex-1"
                  allowDecimal={false}
                  allowNegative={false}
                  value={field.value}
                  onChange={field.onChange}
                />
              )}
            />
          </div>
          <FieldError id={fieldErrorId('bizRegNo')} errors={getFieldErrors(errors.bizRegNo)} />
        </Field>

        {/* 대표자 성명 */}
        <Field>
          <FieldLabel htmlFor="repName" className="mb-2 mt-8">
            대표자 성명
          </FieldLabel>
          <Input
            id="repName"
            placeholder="대표자 성명을 입력해 주세요."
            error={hasFieldError(errors.repName)}
            aria-describedby={fieldErrorId('repName', hasFieldError(errors.repName))}
            {...form.register('repName')}
          />
          <FieldError id={fieldErrorId('repName')} errors={getFieldErrors(errors.repName)} />
        </Field>

        {/* 개업일자 */}
        <Field>
          <FieldLabel htmlFor="startDate" className="mb-2 mt-8">
            개업일자
          </FieldLabel>
          <Controller
            name="startDate"
            control={form.control}
            render={({ field }) => (
              <DatePicker
                id="startDate"
                placeholder="개업일자를 선택해 주세요."
                value={field.value}
                onChange={(date) => field.onChange(date)}
                onBlur={field.onBlur}
                error={hasFieldError(errors.startDate)}
                maxDate={startDateMax}
              />
            )}
          />
          <FieldError id={fieldErrorId('startDate')} errors={getFieldErrors(errors.startDate)} />
        </Field>

        {/* 상호 */}
        <Field>
          <FieldLabel htmlFor="companyName" className="mb-2 mt-8">
            상호
          </FieldLabel>
          <Input
            id="companyName"
            placeholder="상호를 입력해 주세요."
            error={hasFieldError(errors.companyName)}
            aria-describedby={fieldErrorId('companyName', hasFieldError(errors.companyName))}
            {...form.register('companyName')}
          />
          <FieldError
            id={fieldErrorId('companyName')}
            errors={getFieldErrors(errors.companyName)}
          />
        </Field>

        {/* 회사 영문명 */}
        <Field>
          <FieldLabel htmlFor="clientNameEnglish" className="mb-2 mt-8">
            상호(영문,숫자)
          </FieldLabel>
          <Controller
            name="clientNameEnglish"
            control={form.control}
            render={({ field }) => (
              <Input
                {...field}
                id="clientNameEnglish"
                placeholder="영문,숫자만 입력 가능해요."
                error={hasFieldError(errors.clientNameEnglish)}
                aria-describedby={fieldErrorId(
                  'clientNameEnglish',
                  hasFieldError(errors.clientNameEnglish)
                )}
                value={field.value ?? ''}
                onChange={(e) =>
                  field.onChange(e.target.value.toLowerCase().replace(/[^a-z0-9]/g, ''))
                }
              />
            )}
          />
          <FieldError
            id={fieldErrorId('clientNameEnglish')}
            errors={getFieldErrors(errors.clientNameEnglish)}
          />
        </Field>

        {/* 대표전화번호 */}
        <Field>
          <FieldLabel htmlFor="repTelNo" className="mb-2 mt-8">
            대표전화번호
          </FieldLabel>
          <Controller
            name="repTelNo"
            control={form.control}
            render={({ field }) => (
              <InputTel
                {...field}
                id="repTelNo"
                placeholder="대표전화번호를 입력해 주세요."
                error={hasFieldError(errors.repTelNo)}
                aria-describedby={fieldErrorId('repTelNo', hasFieldError(errors.repTelNo))}
                value={field.value}
                onChange={(v) => field.onChange(v)}
              />
            )}
          />
          <FieldError id={fieldErrorId('repTelNo')} errors={getFieldErrors(errors.repTelNo)} />
        </Field>

        {/* 주소 — 라벨 1개 아래 [검색 인풋 + 상세 주소 인풋] 한 그룹 (시안과 동일). */}
        <Field>
          <FieldLabel className="mb-2 mt-8" htmlFor="addr">
            주소
          </FieldLabel>
          <Controller
            name="addr"
            control={form.control}
            render={({ field }) => (
              <GooglePlaceInput
                value={field.value ?? ''}
                // 타이핑·자동완성 선택 양쪽에서 호출. cmdk + Controller 조합에서 field.onChange 만으로는
                // RHF reValidate 가 안 일어나는 케이스 → setValue with shouldValidate 로 명시 트리거.
                onChangeValue={(v) => {
                  form.setValue('addr', v, { shouldValidate: true })
                }}
                // 행사 폼의 placeLatitude=0 sentinel 패턴과 동일 — setValue 대상(addrPlaceId)과 superRefine path 일치.
                // `shouldValidate: true` 가 그 필드 validation 을 트리거해 즉시 에러 set.
                onPlaceCleared={() => {
                  form.setValue('addrPlaceId', '', { shouldValidate: true })
                  // 타이핑 시작 시 직전 zipCode(다른 주소의 우편번호)도 비워 stale 전송 방지
                  form.setValue('zipCode', '', { shouldDirty: true })
                }}
                onPlaceSelected={(placeId) => {
                  form.setValue('addrPlaceId', placeId, { shouldValidate: true })
                }}
                // 자동완성 선택 후 PlaceDetail 응답 도착 시 호출 — Google `address_components.postal_code` 추출
                onAddressResolved={({ postalCode }) => {
                  form.setValue('zipCode', postalCode, { shouldDirty: true })
                }}
                placeholder="도로명·건물명·지번으로 검색해 주세요."
                error={hasFieldError(errors.addr) || hasFieldError(errors.addrPlaceId)}
                country="kr"
                enableMapPreview={false}
                onBlur={field.onBlur}
              />
            )}
          />
          <Input
            id="addrDetail"
            type="text"
            placeholder="상세 주소를 입력해 주세요."
            wrapperClassName="mt-2"
            error={hasFieldError(errors.addrDetail)}
            {...form.register('addrDetail')}
          />
          <FieldError
            id={fieldErrorId('addr')}
            errors={getFieldErrors(errors.addr ?? errors.addrPlaceId)}
          />
          <input type="hidden" {...form.register('zipCode')} />
          <input type="hidden" {...form.register('addrPlaceId')} />
        </Field>

        {/* 다음 버튼: 필수 필드 입력 시 활성화, 클릭 시 Zod 유효성 검사 후 제출 */}
        <Button
          type="submit"
          className="mt-[60px] w-full"
          variant="default"
          size="lg"
          disabled={!isNextEnabled}
        >
          다음
        </Button>

        {/* 로그인 링크: 가입 포기 시 store 초기화 후 로그인 화면으로 */}
        <div className="mt-10 flex justify-center gap-4 text-body-5 text-gray-2">
          이미 계정이 있으신가요?
          <Link
            to="/"
            className="text-body-4 text-gray-4 underline underline-offset-2"
            onClick={() => resetSignupStore()}
          >
            로그인
          </Link>
        </div>
      </form>
    </FormProvider>
  )
}
BusinessInfoForm.displayName = 'BusinessInfoForm'
