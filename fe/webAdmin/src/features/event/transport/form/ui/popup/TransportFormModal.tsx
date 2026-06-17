import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
} from '@repo/api/event-transport'
import { useCodeList } from '@repo/common-code'
import { type Ref, useCallback, useRef, useState } from 'react'
import type { Control, FieldErrors, UseFormReturn } from 'react-hook-form'
import { Controller, FormProvider, useWatch } from 'react-hook-form'

import { useAlert } from '@/shared/hooks/useAlert'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { MSG } from '@/shared/messages/ko'
import { Button } from '@/shared/ui/button'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputNumber } from '@/shared/ui/input-number'
import { Popup } from '@/shared/ui/popup'
import { RadioCardGroup } from '@/shared/ui/radio-card'

import type { TransportFormValues } from '../../../transportFormSchema'
import { isTransportFormSubmittable } from '../../../transportFormSchema'
import { useTransportForm } from '../../useTransportForm'
import { TransportInfoLoad } from './TransportInfoLoadModal'

// ─── isSubmittable 구독 ─────────────────────────────────────────────────────────
// 이전엔 form.watch + 자체 useState(stateRef) 로 isSubmittable 전환 시에만
// re-render하는 구조였지만, 1↔null 전환 그 순간 setState 가 RHF dispatch
// 와 같은 batch 에서 commit 되면서 controlled InputNumber 의 마지막 한 자리가
// 화면에 남는 race(예: 좌석 수 "1"→"") 가 발생했다. useWatch 로 RHF 자체
// subscription 만 사용해 외부 React state 를 끊는다.

const useIsTransportSubmittable = (form: UseFormReturn<TransportFormValues>): boolean => {
  const [
    transportIdentifier,
    seatCapacityCount,
    boardingDeadlineMinutes,
    transportType,
    transportProviderName,
  ] = useWatch({
    control: form.control,
    name: [
      'transportIdentifier',
      'seatCapacityCount',
      'boardingDeadlineMinutes',
      'transportType',
      'transportProviderName',
    ] as const,
  })
  return isTransportFormSubmittable({
    transportIdentifier,
    seatCapacityCount,
    boardingDeadlineMinutes,
    transportType,
    transportProviderName,
  } as TransportFormValues)
}

// ─── 입력 정규식 필터 ──────────────────────────────────────────────────────────

/** 항공사: 영문/한글/공백만 허용 (숫자·특수문자 제외) — Figma WEB_EM_060101_POP_2/2 */
const sanitizeAirlineName = (input: string): string => input.replace(/[^가-힣A-Za-z\s]/g, '')

/** 항공편: 영문+숫자만 허용 — Figma WEB_EM_060101_POP_2/2 */
const sanitizeFlightNumber = (input: string): string => input.replace(/[^A-Za-z0-9]/g, '')

/** IME 조합 중에는 sanitize를 건너뛰어 한글 입력이 끊기지 않도록 한다. */
const SanitizedTextInput = ({
  id,
  value,
  onChange,
  onBlur,
  name,
  inputRef,
  sanitize,
  placeholder,
  maxLength,
  error,
}: {
  id: string
  value: string
  onChange: (value: string) => void
  onBlur: () => void
  name: string
  inputRef: Ref<HTMLInputElement>
  sanitize: (input: string) => string
  placeholder: string
  maxLength: number
  error: boolean
}) => {
  const isComposingRef = useRef(false)

  const commitValue = useCallback(
    (raw: string) => {
      onChange(sanitize(raw))
    },
    [onChange, sanitize]
  )

  return (
    <Input
      id={id}
      type="text"
      placeholder={placeholder}
      maxLength={maxLength}
      error={error}
      value={value}
      onChange={(e) => {
        if (isComposingRef.current) {
          onChange(e.target.value)
          return
        }
        commitValue(e.target.value)
      }}
      onCompositionStart={() => {
        isComposingRef.current = true
      }}
      onCompositionEnd={(e) => {
        isComposingRef.current = false
        commitValue(e.currentTarget.value)
      }}
      onBlur={(e) => {
        isComposingRef.current = false
        commitValue(e.currentTarget.value)
        onBlur()
      }}
      name={name}
      ref={inputRef}
    />
  )
}

SanitizedTextInput.displayName = 'SanitizedTextInput'

// ─── 내부 서브컴포넌트 ──────────────────────────────────────────────────────────

/** 좌석 수 입력 필드 (BUS / AIR 공용) */
const SeatCapacityField = ({
  control,
  errors,
}: {
  control: Control<TransportFormValues>
  errors: FieldErrors<TransportFormValues>
}) => (
  <Controller
    name="seatCapacityCount"
    control={control}
    render={({ field, fieldState }) => (
      <Field>
        <FieldLabel className="mb-2">좌석 수</FieldLabel>
        <InputNumber
          value={field.value != null ? String(field.value) : ''}
          // 빈 값은 null. undefined 로 전달하면 RHF useController 가 마운트 시 캐시된
          // defaultValue (수정 모드의 initialData.seatCapacityCount) 로 폴백해 화면이
          // 원래 값으로 snap back 된다.
          onChange={(v) => field.onChange(v === '' ? null : Number(v))}
          placeholder="좌석 수 입력"
          maxLength={4}
          onBlur={field.onBlur}
          error={hasFieldError(fieldState.error)}
        />
        <FieldError
          id={fieldErrorId('seatCapacityCount')}
          errors={getFieldErrors(errors.seatCapacityCount)}
        />
      </Field>
    )}
  />
)

/** 탑승 마감시간 — "출발 시간 [숫자] 분 전" (BUS / AIR 공용) */
const BoardingDeadlineSection = ({
  control,
  errors,
}: {
  control: Control<TransportFormValues>
  errors: FieldErrors<TransportFormValues>
}) => (
  <div className="mt-7">
    <FieldLabel className="mb-2">탑승 마감시간</FieldLabel>
    <Controller
      name="boardingDeadlineMinutes"
      control={control}
      render={({ field, fieldState }) => (
        <Field>
          <div className="flex items-center gap-2">
            <span className="shrink-0 text-body-5">출발 시간</span>
            <div className="flex-1">
              <InputNumber
                value={field.value != null ? String(field.value) : ''}
                // null 사용 — RHF useController undefined 폴백 회피 (좌석 수 동일 이유)
                onChange={(v) => field.onChange(v === '' ? null : Number(v))}
                placeholder="숫자 입력"
                maxLength={4}
                onBlur={field.onBlur}
                error={hasFieldError(fieldState.error)}
              />
            </div>
            <span className="shrink-0 text-body-5">분 전</span>
          </div>
          <FieldError
            id={fieldErrorId('boardingDeadlineMinutes')}
            errors={getFieldErrors(errors.boardingDeadlineMinutes)}
          />
        </Field>
      )}
    />
  </div>
)

// ─── BUS 전용 필드 섹션 ─────────────────────────────────────────────────────────
// TransportFormModal 외부에 정의해 컴포넌트 타입을 안정화 — 리렌더 시 파이버 identity 유지

const BusSection = ({
  control,
  errors,
  register,
  hasReusableBusTransport,
  onOpenLoad,
}: {
  control: Control<TransportFormValues>
  errors: FieldErrors<TransportFormValues>
  register: UseFormReturn<TransportFormValues>['register']
  hasReusableBusTransport: boolean
  onOpenLoad: () => void
}) => (
  <>
    <div className="flex gap-2">
      <Field>
        <FieldLabel htmlFor="transportIdentifier" className="mb-2">
          버스 번호
        </FieldLabel>
        <Input
          id="transportIdentifier"
          type="text"
          placeholder="버스 번호 입력"
          maxLength={10}
          error={hasFieldError(errors.transportIdentifier)}
          aria-describedby={fieldErrorId(
            'transportIdentifier',
            hasFieldError(errors.transportIdentifier)
          )}
          {...register('transportIdentifier')}
        />
        <FieldError
          id={fieldErrorId('transportIdentifier')}
          errors={getFieldErrors(errors.transportIdentifier)}
        />
      </Field>
      <SeatCapacityField control={control} errors={errors} />
    </div>
    <BoardingDeadlineSection control={control} errors={errors} />
    <Button
      variant="common"
      size="lg"
      className="mt-7 w-full"
      disabled={!hasReusableBusTransport}
      onClick={onOpenLoad}
    >
      기존 정보 불러오기
    </Button>
  </>
)

BusSection.displayName = 'BusSection'

// ─── AIR 전용 필드 섹션 ─────────────────────────────────────────────────────────

const AirSection = ({
  control,
  errors,
  hasReusableAirTransport,
  onOpenLoad,
}: {
  control: Control<TransportFormValues>
  errors: FieldErrors<TransportFormValues>
  hasReusableAirTransport: boolean
  onOpenLoad: () => void
}) => (
  <>
    <Controller
      name="transportProviderName"
      control={control}
      render={({ field }) => (
        <Field>
          <FieldLabel htmlFor="transportProviderName" className="mb-2">
            항공사
          </FieldLabel>
          <SanitizedTextInput
            id="transportProviderName"
            placeholder="항공사 입력"
            maxLength={10}
            error={hasFieldError(errors.transportProviderName)}
            value={field.value ?? ''}
            sanitize={sanitizeAirlineName}
            onChange={field.onChange}
            onBlur={field.onBlur}
            name={field.name}
            inputRef={field.ref}
          />
          <FieldError
            id={fieldErrorId('transportProviderName')}
            errors={getFieldErrors(errors.transportProviderName)}
          />
        </Field>
      )}
    />
    <div className="mt-4 flex gap-2">
      <Controller
        name="transportIdentifier"
        control={control}
        render={({ field }) => (
          <Field>
            <FieldLabel htmlFor="transportIdentifier" className="mb-2">
              항공편
            </FieldLabel>
            <SanitizedTextInput
              id="transportIdentifier"
              placeholder="항공편 번호 입력"
              maxLength={8}
              error={hasFieldError(errors.transportIdentifier)}
              value={field.value ?? ''}
              sanitize={sanitizeFlightNumber}
              onChange={field.onChange}
              onBlur={field.onBlur}
              name={field.name}
              inputRef={field.ref}
            />
            <FieldError
              id={fieldErrorId('transportIdentifier')}
              errors={getFieldErrors(errors.transportIdentifier)}
            />
          </Field>
        )}
      />
      <SeatCapacityField control={control} errors={errors} />
    </div>
    <BoardingDeadlineSection control={control} errors={errors} />
    <Button
      variant="common"
      size="lg"
      className="mt-7 w-full"
      disabled={!hasReusableAirTransport}
      onClick={onOpenLoad}
    >
      기존 정보 불러오기
    </Button>
  </>
)

AirSection.displayName = 'AirSection'

// ─── 컴포넌트 Props ────────────────────────────────────────────────────────────

export interface TransportFormProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  eventScheduleNo: number
  /** 그리드와 동일 소스 — 기존 정보 불러오기(버튼·하위 팝업)에 API 재조회 없이 사용 */
  eventScheduleListForReuse: EventTransportScheduleListItem[]
  /** 수정 모드일 때 기존 교통수단 데이터 */
  initialData?: EventTransportListItem
  /** 등록 모달 재오픈(이미 open) 시 폼 reset — `useTransportForm`에 전달 */
  formResetKey?: number
}

export const TransportFormModal = ({
  open,
  onOpenChange,
  title,
  eventScheduleNo,
  eventScheduleListForReuse,
  initialData,
  formResetKey,
}: TransportFormProps) => {
  const [openLoad, setOpenLoad] = useState(false)
  const { alert } = useAlert()

  const {
    form,
    isEdit,
    isPending,
    handleSubmit,
    handleLoadReusable,
    hasReusableBusTransport,
    hasReusableAirTransport,
    transportType,
  } = useTransportForm({
    eventScheduleNo,
    eventScheduleListForReuse,
    initialData,
    formOpen: open,
    formResetKey,
    onSuccess: () => onOpenChange(false),
  })

  const isSubmittable = useIsTransportSubmittable(form)
  const {
    control,
    formState: { errors },
    register,
  } = form
  const { map: transportTypeLabel } = useCodeList('TRANSPORT_TYPE')

  const handleCancel = useCallback(async (): Promise<boolean | void> => {
    if (!form.formState.isDirty) {
      onOpenChange(false)
      return
    }
    const ok = await alert.confirm({
      description: MSG.common.discardUnsavedConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return false
    onOpenChange(false)
  }, [form.formState.isDirty, alert, onOpenChange])

  return (
    <>
      <Popup
        open={open}
        onOpenChange={onOpenChange}
        title={title}
        cancelText="취소"
        confirmText={isEdit ? '수정' : '등록'}
        size="sm"
        confirmDisabled={isPending || !isSubmittable}
        onConfirm={handleSubmit}
        onCancel={handleCancel}
      >
        <div className="mb-4">
          <FormProvider {...form}>
            <div className="w-full space-y-8">
              {/* 교통수단 유형 */}
              <Controller
                name="transportType"
                control={control}
                render={({ field }) => (
                  <Field>
                    <FieldLabel className="mb-2">교통수단</FieldLabel>
                    <RadioCardGroup
                      items={[
                        {
                          value: 'BUS',
                          label: transportTypeLabel['BUS'] ?? '',
                          icon: (
                            <img src="/images/icons/icon_bus_gray.svg" className="h-8 w-8" alt="" />
                          ),
                          iconActive: (
                            <img
                              src="/images/icons/icon_bus_active.svg"
                              className="h-8 w-8"
                              alt=""
                            />
                          ),
                          disabled: isEdit, // 수정 시 유형 변경 불가 (37405)
                        },
                        {
                          value: 'AIR',
                          label: transportTypeLabel['AIR'] ?? '',
                          icon: (
                            <img
                              src="/images/icons/icon_airplane_gray.svg"
                              className="h-8 w-8"
                              alt=""
                            />
                          ),
                          iconActive: (
                            <img
                              src="/images/icons/icon_airplane_active.svg"
                              className="h-8 w-8"
                              alt=""
                            />
                          ),
                          disabled: isEdit,
                        },
                      ]}
                      value={field.value}
                      onChange={field.onChange}
                      columns={2}
                    />
                  </Field>
                )}
              />

              <div className="rounded-xl border border-input p-7">
                {transportType === 'BUS' && (
                  <BusSection
                    control={control}
                    errors={errors}
                    register={register}
                    hasReusableBusTransport={hasReusableBusTransport}
                    onOpenLoad={() => setOpenLoad(true)}
                  />
                )}
                {transportType === 'AIR' && (
                  <AirSection
                    control={control}
                    errors={errors}
                    hasReusableAirTransport={hasReusableAirTransport}
                    onOpenLoad={() => setOpenLoad(true)}
                  />
                )}
              </div>
            </div>
          </FormProvider>
        </div>
      </Popup>

      <TransportInfoLoad
        open={openLoad}
        onOpenChange={setOpenLoad}
        transportType={transportType}
        schedules={eventScheduleListForReuse}
        excludeEventTransportNo={initialData?.eventTransportNo}
        onSelect={handleLoadReusable}
      />
    </>
  )
}

TransportFormModal.displayName = 'TransportFormModal'
