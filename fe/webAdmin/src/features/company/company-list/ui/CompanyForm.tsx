import { zodResolver } from '@hookform/resolvers/zod'
import type { Client } from '@repo/api/client-manage'
import { useEffect } from 'react'
import { Controller, FormProvider, useForm } from 'react-hook-form'

import { useMaskingEnabled } from '@/features/masking/useMaskingEnabled'
import { GooglePlaceInput } from '@/shared/components/GooglePlaceInput'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { formatBizRegNo } from '@/shared/lib/format'
import { type CompanyFormData, companyFormSchema } from '@/shared/lib/validation/company'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputTel } from '@/shared/ui/input-tel'

interface CompanyFormProps {
  initialData?: Client
  onSubmit?: (data: CompanyFormData) => void | Promise<void>
  isSubmitting?: boolean
  /** 수정 버튼 아래 좌측에 '목록보기' 버튼 노출 (O 권한 전용) */
  showListButton?: boolean
  /** 목록보기 클릭 핸들러 */
  onListClick?: () => void
}

/**
 * 회사 정보 폼 — 주소는 `GooglePlaceInput` 인라인 자동완성 (한국 한정, 지도 미리보기 비활성).
 * 우편번호 입력란은 UI에 없고 hidden 으로만 유지 — 자동완성 항목 선택 시
 * `onAddressResolved` 콜백으로 Google Places `address_components.postal_code` 가 silent set 된다.
 * 서버 `clientManage/updateClient` 가 `zipCode` 5~6자리를 필수로 요구. initialData 의 zipCode 가 있으면
 * 폼 default 로 채워지고, 사용자가 주소를 재검색하면 새 우편번호로 덮어쓰여진다.
 */
export const CompanyForm = ({ initialData, onSubmit, isSubmitting, showListButton, onListClick }: CompanyFormProps) => {
  /**
   * 마스킹 세션 미인증/만료 시 폼 전체를 disabled — 조회만 가능, 수정·저장 차단.
   * 서버도 마스킹 세션 기반으로 update를 막지만 FE 사전 차단으로 사용자 작업 손실·혼란 방지.
   * 목록보기 버튼은 마스킹과 무관하므로 fieldset 밖에 둔다.
   */
  const maskingEnabled = useMaskingEnabled()

  const form = useForm<CompanyFormData>({
    resolver: zodResolver(companyFormSchema),
    mode: 'onTouched',
    reValidateMode: 'onChange',
    defaultValues: initialData
      ? {
        clientName: initialData.clientName,
        clientNameEnglish: initialData.clientNameEnglish,
        representativeName: initialData.representativeName ?? '',
        repTelNo: initialData.representativeTelephoneNumber,
        zipCode: initialData.zipCode,
        addr: initialData.address,
        addrDetail: initialData.addressDetail ?? '',
        // 서버 저장 주소는 이미 검증된 것으로 간주(sentinel) — 사용자가 인풋을 수정하면 onChangeValue가 clear.
        addrPlaceId: initialData.address ? 'SERVER_RESTORED' : '',
      }
      : {
        clientName: '',
        clientNameEnglish: '',
        representativeName: '',
        repTelNo: '',
        zipCode: '',
        addr: '',
        addrDetail: '',
        addrPlaceId: '',
      },
  })

  const { reset } = form

  useEffect(() => {
    if (!initialData) return
    reset({
      clientName: initialData.clientName,
      clientNameEnglish: initialData.clientNameEnglish,
      representativeName: initialData.representativeName ?? '',
      repTelNo: initialData.representativeTelephoneNumber,
      zipCode: initialData.zipCode,
      addr: initialData.address,
      addrDetail: initialData.addressDetail ?? '',
      addrPlaceId: initialData.address ? 'SERVER_RESTORED' : '',
    })
  }, [initialData, reset])

  const { errors } = form.formState

  // 주소 필드만 mount 시 1회 검증 — addr/addrPlaceId 표준 `.min(1)` 규칙으로 RHF errors 에 안정적으로 반영.
  // RHF useForm 의 form 은 렌더 간 안정 참조라 deps [form] = mount 1회 실행. exhaustive-deps 가
  // form.trigger 사용 시 form 전체를 요구하므로 deps 를 좁히지 않는다(WA-D3).
  useEffect(() => {
    void form.trigger(['addr', 'addrPlaceId'])
  }, [form])

  return (
    <FormProvider {...form}>
      <form onSubmit={form.handleSubmit((data) => onSubmit?.(data))} className="w-full mt-10" noValidate>
        <fieldset disabled={!maskingEnabled} className="m-0 p-0 border-0 space-y-8">
        {/* 상호 — API clientName */}
        <Controller
          name="clientName"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="company-clientName" className="mb-2">상호</FieldLabel>
              <Input
                {...field}
                id="company-clientName"
                placeholder="상호명을 입력해 주세요."
                error={hasFieldError(errors.clientName)}
                aria-describedby={fieldErrorId('company-clientName', hasFieldError(errors.clientName))}
              />
              <FieldError id={fieldErrorId('company-clientName')} errors={getFieldErrors(errors.clientName)} />
            </Field>
          )}
        />

        {/* 회사 영문명 — API clientNameEnglish */}
        <Controller
          name="clientNameEnglish"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="company-clientNameEnglish" className="mb-2">회사 영문명</FieldLabel>
              <Input
                {...field}
                id="company-clientNameEnglish"
                placeholder="회사 영문명을 입력해 주세요."
                error={hasFieldError(errors.clientNameEnglish)}
                aria-describedby={fieldErrorId('company-clientNameEnglish', hasFieldError(errors.clientNameEnglish))}
              />
              <FieldError id={fieldErrorId('company-clientNameEnglish')} errors={getFieldErrors(errors.clientNameEnglish)} />
            </Field>
          )}
        />

        {/* 사업자등록번호 — read-only 표시 전용 (수정 불가, API 요청은 detail.bizRegNo 원본 전달) */}
        <Field>
          <FieldLabel htmlFor="bizRegNo" className="mb-2">사업자등록번호</FieldLabel>
          <Input
            id="bizRegNo"
            value={formatBizRegNo.format(initialData?.bizRegNo ?? '')}
            readOnly
            disabled
          />
        </Field>
        <Controller
          name="repTelNo"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="repTelNo" className="mb-2">대표전화번호</FieldLabel>
              <InputTel
                {...field}
                id="repTelNo"
                placeholder="01012341234"
                error={hasFieldError(errors.repTelNo)}
                aria-describedby={fieldErrorId('repTelNo', hasFieldError(errors.repTelNo))}
                value={field.value}
                onChange={(v) => field.onChange(v)}
              />
              <FieldError id={fieldErrorId('repTelNo')} errors={getFieldErrors(errors.repTelNo)} />
            </Field>
          )}
        />

        {/* 주소 — 라벨 1개 아래 [검색 인풋 + 상세 주소 인풋] 한 그룹 (시안과 동일). */}
        <Field>
          <FieldLabel className="mb-2" htmlFor="addr">주소</FieldLabel>
          <Controller
            name="addr"
            control={form.control}
            render={({ field }) => (
              <GooglePlaceInput
                value={field.value ?? ''}
                // cmdk + Controller 조합에서 field.onChange 만으로는 RHF reValidate 가 안 일어남 → 명시 트리거
                onChangeValue={(v) => {
                  form.setValue('addr', v, { shouldValidate: true })
                }}
                // 행사 폼의 placeLatitude=0 sentinel 패턴과 동일 — setValue 대상(addrPlaceId)과 superRefine path 일치.
                onPlaceCleared={() => {
                  form.setValue('addrPlaceId', '', { shouldValidate: true })
                  form.setValue('zipCode', '', { shouldDirty: true })
                }}
                onPlaceSelected={(placeId) => {
                  form.setValue('addrPlaceId', placeId, { shouldValidate: true })
                }}
                onAddressResolved={({ postalCode }) => {
                  form.setValue('zipCode', postalCode, { shouldDirty: true })
                }}
                placeholder="회사 주소를 검색해 주세요."
                error={hasFieldError(errors.addr) || hasFieldError(errors.addrPlaceId)}
                country="kr"
                enableMapPreview={false}
                onBlur={field.onBlur}
              />
            )}
          />
          <Controller
            name="addrDetail"
            control={form.control}
            render={({ field }) => (
              <Input
                {...field}
                id="addrDetail"
                type="text"
                placeholder="상세 주소를 입력해 주세요."
                wrapperClassName="mt-2"
                error={hasFieldError(errors.addrDetail)}
                aria-describedby={fieldErrorId('addrDetail', hasFieldError(errors.addrDetail))}
              />
            )}
          />
          <FieldError id={fieldErrorId('addr')} errors={getFieldErrors(errors.addr ?? errors.addrPlaceId)} />
          <Controller
            name="zipCode"
            control={form.control}
            render={({ field }) => (
              <input type="hidden" {...field} />
            )}
          />
          <Controller
            name="addrPlaceId"
            control={form.control}
            render={({ field }) => (
              <input type="hidden" {...field} value={field.value ?? ''} />
            )}
          />
        </Field>
        <Controller
          name="representativeName"
          control={form.control}
          render={({ field }) => (
            <Field>
              <FieldLabel htmlFor="company-representativeName" className="mb-2">대표자 성명</FieldLabel>
              <Input
                {...field}
                id="company-representativeName"
                error={hasFieldError(errors.representativeName)}
                aria-describedby={fieldErrorId('company-representativeName', hasFieldError(errors.representativeName))}
              />
              <FieldError id={fieldErrorId('company-representativeName')} errors={getFieldErrors(errors.representativeName)} />
            </Field>
          )}
        />

        <div className="pt-7">
          <Button
            type="submit"
            className="w-full"
            size="lg"
            disabled={isSubmitting}
          >
            수정
          </Button>
        </div>
        </fieldset>
        {/* 목록보기는 마스킹 인증과 무관하므로 fieldset 밖에 둬 항상 활성 */}
        {showListButton && (
          <div className="flex justify-center mt-10">
            <Button
              type="button"
              variant="border"
              className="min-w-[80px] text-gray-2"
              onClick={onListClick}
            >
              목록보기
            </Button>
          </div>
        )}
      </form>
    </FormProvider>
  )
}

CompanyForm.displayName = 'CompanyForm'
