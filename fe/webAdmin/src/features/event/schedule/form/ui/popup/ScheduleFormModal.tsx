import { zodResolver } from '@hookform/resolvers/zod'
import { useCodeList } from '@repo/common-code'
import { getCodeIcon } from '@repo/icons/map'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { Controller, type Resolver, useForm } from 'react-hook-form'

import { useEventSelectionStore } from '@/entities/event/store'
import {
  EMPTY_SCHEDULE_TIME_RANGE,
  scheduleTimeRangeFromDatetime12,
  scheduleTimeRangeToApiDatetimes,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { ScheduleTimeRangeField } from '@/features/event/schedule/_shared/form-fields/ScheduleTimeRangeField'
import { isMoveScheduleType, NOTICE_MAX_LENGTH } from '@/features/event/schedule/constants'
import {
  SCHEDULE_FORM_TITLE_MAX_LEN,
  scheduleFormRhfSchema,
  type ScheduleFormValues,
} from '@/features/event/schedule/form/scheduleFormSchema'
import { buildSchedulePlacePayload } from '@/features/event/schedule/form/schedulePlacePayload.utils'
import {
  useInsertSchedule,
  useUpdateSchedule,
} from '@/features/event/schedule/form/useSaveSchedule'
import { formatScheduleDateLabel } from '@/features/event/schedule/schedule.utils'
import type { ScheduleFormModalProps } from '@/features/event/schedule/types'
import { type GooglePlaceResolvedPayload } from '@/shared/components/GooglePlaceInput'
import { env } from '@/shared/config/env'
import { useAlert } from '@/shared/hooks/useAlert'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { toYmd } from '@/shared/lib/format'
import { ensureGooglePlacesLoaded } from '@/shared/lib/googleMapsLoader'
import { cn } from '@/shared/lib/utils'
import { MSG } from '@/shared/messages/ko'
import { Button } from '@/shared/ui/button'
import { FieldError } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { Textarea } from '@/shared/ui/textarea'

import { ScheduleFormPlaceSection } from './ScheduleFormPlaceSection'

// ─── defaultValues ───────────────────────────────────────────────────────────

const getDefaultValues = (
  initialData: ScheduleFormModalProps['initialData']
): ScheduleFormValues => ({
  title: initialData?.scheduleName ?? '',
  scheduleType: initialData?.scheduleType ?? '',
  ...(initialData?.startDatetime && initialData?.endDatetime
    ? scheduleTimeRangeFromDatetime12(initialData.startDatetime, initialData.endDatetime)
    : EMPTY_SCHEDULE_TIME_RANGE),
  departure: initialData?.departurePlaceName ?? '',
  destination: initialData?.arrivalPlaceName ?? '',
  place: initialData?.departurePlaceName ?? '',
  departurePlaceGuide: initialData?.departurePlaceGuideText ?? '',
  arrivalPlaceGuide: initialData?.arrivalPlaceGuideText ?? '',
  operatorNotice: initialData?.operatorNoticeContent ?? '',
  scheduleNotice: initialData?.allNoticeContent ?? '',
})

const orEmpty = (v: string | undefined): string => v ?? ''

// 유형(이동↔비이동) 전환 시 장소 필드(place ↔ departure/destination)가 mount/unmount 되며
// 언마운트된 필드는 RHF 값이 `undefined` 로 빠진다. `z.string()` 은 undefined 를 invalid_type 으로
// 거부해 폼이 영구 invalid(등록 비활성)가 되므로, 검증 직전 빈 문자열로 코어싱한다.
//
// ⚠ 스키마 결합 계약: 이 코어싱은 scheduleFormRhfSchema 의 departure/destination/place/departurePlaceGuide/arrivalPlaceGuide 가
//   `z.string()`(min 제약 없음)임을 전제한다. 해당 필드에 `.min(1)` 등을 추가하면 언마운트 필드가
//   ''(빈 문자열)로 검증을 통과해 버그가 재발하므로, 필수 여부는 반드시 superRefine 의 유형 분기에서만
//   판단한다. 실제 필수 검증: scheduleFormSchema.ts superRefine (move → departure/destination, else → place).
const baseScheduleResolver = zodResolver(scheduleFormRhfSchema)
const scheduleFormResolver: Resolver<ScheduleFormValues> = (values, context, options) =>
  baseScheduleResolver(
    {
      ...values,
      departure: orEmpty(values.departure),
      destination: orEmpty(values.destination),
      place: orEmpty(values.place),
      departurePlaceGuide: orEmpty(values.departurePlaceGuide),
      arrivalPlaceGuide: orEmpty(values.arrivalPlaceGuide),
    },
    context,
    options
  )

// ─── ScheduleFormModal ────────────────────────────────────────────────────────

export const ScheduleFormModal = ({
  open,
  onOpenChange,
  selectedDate,
  initialData,
}: ScheduleFormModalProps) => {
  const { list: scheduleTypeOptions } = useCodeList('SCHEDULE_TYPE')
  /** `useEventSelectionFromSearch`가 URL search를 즉시 store에 반영 — SSOT는 URL, 소비는 store */
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const insertEventCode = selectedEventCode?.trim() || null

  const isEditMode = !!initialData

  const { alert } = useAlert()

  const form = useForm<ScheduleFormValues>({
    resolver: scheduleFormResolver,
    defaultValues: getDefaultValues(initialData),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })

  // 지도 연동 비직렬화 상태 — RHF 폼 필드 외부 관리
  const [departureInputType, setDepartureInputType] = useState<'map' | 'text'>('map')
  const [departurePlaceResolved, setDeparturePlaceResolved] =
    useState<GooglePlaceResolvedPayload | null>(null)
  const [destinationInputType, setDestinationInputType] = useState<'map' | 'text'>('map')
  const [arrivalPlaceResolved, setArrivalPlaceResolved] =
    useState<GooglePlaceResolvedPayload | null>(null)
  const [placeResolved, setPlaceResolved] = useState<GooglePlaceResolvedPayload | null>(null)
  const [placeInputType, setPlaceInputType] = useState<'map' | 'text'>('map')

  const scheduleTypeWatched = form.watch('scheduleType')
  const moveType = isMoveScheduleType(scheduleTypeWatched)
  const departurePlaceGuideWatched = form.watch('departurePlaceGuide')
  const arrivalPlaceGuideWatched = form.watch('arrivalPlaceGuide')

  // 서버 응답 좌표 존재 여부 — 있으면 지오코딩 없이 지도 미리보기 즉시 표시
  const hasDepartureCoords =
    isEditMode && !!initialData?.departureLatitude && !!initialData?.departureLongitude
  const hasArrivalCoords =
    isEditMode && !!initialData?.arrivalLatitude && !!initialData?.arrivalLongitude

  // 팝업 열릴 때 Google Maps 스크립트 선제 로드 — 사용자 첫 입력 전에 준비
  useEffect(() => {
    if (!open) return
    const apiKey = env.VITE_GOOGLE_MAPS_API_KEY
    if (!apiKey) return
    void ensureGooglePlacesLoaded(apiKey)
  }, [open])

  // ─── 열릴 때 폼·지도 상태 초기화 ─────────────────────────────────────────────

  const [inputKey, setInputKey] = useState(0)

  // open 변경 시점의 최신 initialData를 읽기 위해 ref 사용 — deps에 포함하면 열려 있는 중에도 재초기화됨
  const initialDataRef = useRef(initialData)
  initialDataRef.current = initialData

  useLayoutEffect(() => {
    if (!open) return
    const data = initialDataRef.current
    form.reset(getDefaultValues(data))
    if (data) void form.trigger()
    setDepartureInputType('map')
    setDestinationInputType('map')
    setPlaceInputType('map')
    setInputKey((k) => k + 1)
    // 서버 좌표가 있으면 미리 채워 지오코딩 생략 — 없으면 null 초기화(기존과 동일)
    const depLat = data?.departureLatitude
    const depLng = data?.departureLongitude
    const arrLat = data?.arrivalLatitude
    const arrLng = data?.arrivalLongitude
    setDeparturePlaceResolved(
      depLat && depLng ? { placeId: '', latitude: depLat, longitude: depLng } : null
    )
    setArrivalPlaceResolved(
      arrLat && arrLng ? { placeId: '', latitude: arrLat, longitude: arrLng } : null
    )
    setPlaceResolved(depLat && depLng ? { placeId: '', latitude: depLat, longitude: depLng } : null)
  }, [open, form])

  // ─── 폼 전체 초기화 ───────────────────────────────────────────────────────────

  const resetForm = () => {
    form.reset(getDefaultValues(undefined))
    setDepartureInputType('map')
    setDestinationInputType('map')
    setPlaceInputType('map')
    setDeparturePlaceResolved(null)
    setArrivalPlaceResolved(null)
    setPlaceResolved(null)
  }

  // ─── 장소 payload 조립 ────────────────────────────────────────────────────────

  const buildPlacePayload = () => {
    // 유형 전환으로 언마운트된 장소 필드는 form.getValues() 에서 undefined 로 빠질 수 있다
    // (이동 모드의 place, 비이동 모드의 departure/destination). undefined.trim() 크래시 방지로 '' 폴백.
    const {
      departure = '',
      destination = '',
      place = '',
      departurePlaceGuide = '',
      arrivalPlaceGuide = '',
    } = form.getValues()
    return buildSchedulePlacePayload({
      moveType,
      departure,
      destination,
      place,
      departurePlaceGuide,
      arrivalPlaceGuide,
      departureInputType,
      destinationInputType,
      placeInputType,
      departurePlaceResolved,
      arrivalPlaceResolved,
      placeResolved,
    })
  }

  // ─── mutation ────────────────────────────────────────────────────────────────

  const insertSchedule = useInsertSchedule(async () => {
    await alert.success(MSG.schedule.registered)
    onOpenChange(false)
    resetForm()
  })

  const updateSchedule = useUpdateSchedule(async () => {
    await alert.success(MSG.schedule.updated)
    onOpenChange(false)
    resetForm()
  })

  const handleSubmit = () => {
    if (!selectedDate) return
    const isPendingMutation = isEditMode ? updateSchedule.isPending : insertSchedule.isPending
    if (isPendingMutation) return

    const { scheduleType, title, operatorNotice, scheduleNotice, ...timeRange } = form.getValues()

    if (isEditMode) {
      if (!insertEventCode) return
      const eventDate = initialData.eventDate
      if (eventDate.length !== 8) return
      const { startDatetime, endDatetime } = scheduleTimeRangeToApiDatetimes(eventDate, timeRange)
      updateSchedule.mutate({
        eventScheduleCode: initialData.eventScheduleCode,
        eventDate,
        startDatetime,
        endDatetime,
        scheduleType,
        scheduleName: title.trim(),
        ...buildPlacePayload(),
        ...(operatorNotice && { operatorNoticeContent: operatorNotice }),
        ...(scheduleNotice && { allNoticeContent: scheduleNotice }),
      })
    } else {
      if (!insertEventCode) return
      const eventDate = toYmd(selectedDate.id)
      if (eventDate.length !== 8) return
      const { startDatetime, endDatetime } = scheduleTimeRangeToApiDatetimes(eventDate, timeRange)
      insertSchedule.mutate({
        eventCode: insertEventCode,
        eventScheduleCode: crypto.randomUUID(),
        eventDate,
        startDatetime,
        endDatetime,
        scheduleType,
        scheduleName: title.trim(),
        ...buildPlacePayload(),
        ...(operatorNotice && { operatorNoticeContent: operatorNotice }),
        ...(scheduleNotice && { allNoticeContent: scheduleNotice }),
      })
    }
  }

  const handleCancel = async (): Promise<boolean | void> => {
    if (!form.formState.isDirty) {
      resetForm()
      onOpenChange(false)
      return
    }
    const ok = await alert.confirm({
      description: MSG.common.discardUnsavedConfirm,
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return false
    resetForm()
    onOpenChange(false)
  }

  const isPending = isEditMode ? updateSchedule.isPending : insertSchedule.isPending
  const confirmDisabled = !form.formState.isValid || (!isEditMode && !insertEventCode) || isPending
  const { errors } = form.formState

  // ─── 렌더 ────────────────────────────────────────────────────────────────────

  return (
    <Popup
      open={open}
      onOpenChange={onOpenChange}
      title={isEditMode ? '일정 수정' : '일정 추가'}
      size="md"
      cancelText="취소"
      confirmText={isEditMode ? '수정' : '등록'}
      onCancel={handleCancel}
      onConfirm={handleSubmit}
      confirmDisabled={confirmDisabled}
    >
      <div className="space-y-6 pb-4">
        {/* 제목 */}
        <div className="flex items-start gap-4">
          <label htmlFor="schedule-form-title" className="min-w-[120px] shrink-0 text-body-1">
            제목
          </label>
          <div className="min-w-0 flex-1">
            <Input
              id="schedule-form-title"
              placeholder="일정 제목을 입력해 주세요. (최대 20자)"
              {...form.register('title')}
              maxLength={SCHEDULE_FORM_TITLE_MAX_LEN}
              error={hasFieldError(errors.title)}
              aria-describedby={fieldErrorId('title', hasFieldError(errors.title))}
            />
            <FieldError
              id={fieldErrorId('title')}
              className="mt-1 text-body-5"
              errors={getFieldErrors(errors.title)}
            />
          </div>
        </div>

        {/* 날짜 */}
        <div className="flex items-center gap-4">
          <label htmlFor="schedule-form-date" className="min-w-[120px] text-body-1">
            날짜
          </label>
          <Input id="schedule-form-date" value={formatScheduleDateLabel(selectedDate)} readOnly />
        </div>

        <ScheduleTimeRangeField
          control={form.control}
          startHourError={errors.startHour}
          onAfterChange={() =>
            void form.trigger(['startHour', 'startMinute', 'endHour', 'endMinute'])
          }
        />

        {/* 유형 */}
        <div className="flex items-center gap-4">
          <label id="schedule-form-type-label" className="min-w-[120px] text-body-1">
            유형
          </label>
          <div role="group" aria-labelledby="schedule-form-type-label" className="flex-1">
            <Controller
              control={form.control}
              name="scheduleType"
              render={({ field }) => (
                <div className="flex flex-wrap gap-2">
                  {scheduleTypeOptions.map((option) => {
                    const isSelected = field.value === option.value
                    const TypeIcon = getCodeIcon('SCHEDULE_TYPE', option.value.toUpperCase())
                    return (
                      <Button
                        key={option.value}
                        type="button"
                        variant={isSelected ? 'outline' : 'ghost'}
                        onClick={() => field.onChange(option.value)}
                        className={cn(
                          'flex h-10 w-20 shrink-0 items-center justify-center gap-1 rounded-full px-2 font-normal',
                          !isSelected && 'border border-input'
                        )}
                      >
                        {TypeIcon && <TypeIcon className="size-6 shrink-0" aria-hidden />}
                        <span>{option.label}</span>
                      </Button>
                    )
                  })}
                </div>
              )}
            />
            <div className="mt-4 flex items-center gap-2 text-body-5 text-gray-2">
              <div className="h-1 w-1 rounded-full bg-disabled-foreground2" />
              일정 유형이 "이동"으로 설정된 일정에만 교통수단 정보를 등록할 수 있습니다.
            </div>
            <FieldError
              id={fieldErrorId('scheduleType')}
              className="mt-2 text-body-5"
              errors={getFieldErrors(errors.scheduleType)}
            />
          </div>
        </div>

        {/* 출발지 + 도착지 (이동 일정) / 장소 (그 외) */}
        <ScheduleFormPlaceSection
          moveType={moveType}
          control={form.control}
          errors={errors}
          inputKey={inputKey}
          isEditMode={isEditMode}
          initialData={initialData}
          hasDepartureCoords={hasDepartureCoords}
          hasArrivalCoords={hasArrivalCoords}
          departurePlaceGuideWatched={departurePlaceGuideWatched}
          arrivalPlaceGuideWatched={arrivalPlaceGuideWatched}
          onDepartureMapGuideChange={(val) =>
            form.setValue('departurePlaceGuide', val, { shouldDirty: true })
          }
          onArrivalMapGuideChange={(val) =>
            form.setValue('arrivalPlaceGuide', val, { shouldDirty: true })
          }
          departureInputType={departureInputType}
          onDepartureInputTypeChange={setDepartureInputType}
          onDeparturePlaceResolved={setDeparturePlaceResolved}
          destinationInputType={destinationInputType}
          onDestinationInputTypeChange={setDestinationInputType}
          onArrivalPlaceResolved={setArrivalPlaceResolved}
          onPlaceResolved={setPlaceResolved}
          placeInputType={placeInputType}
          onPlaceInputTypeChange={setPlaceInputType}
        />

        {/* 운영자 공지 */}
        <div className="flex items-start gap-4">
          <label
            htmlFor="schedule-form-operator-notice"
            className="min-w-[120px] shrink-0 text-body-1"
          >
            운영자 공지
          </label>
          <div className="min-w-0 flex-1">
            <Controller
              control={form.control}
              name="operatorNotice"
              render={({ field }) => (
                <Textarea
                  id="schedule-form-operator-notice"
                  placeholder="행사 운영자에게 공유할 내용을 입력해 주세요."
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  maxLength={NOTICE_MAX_LENGTH}
                  showCharCount
                  className="min-h-[120px]"
                />
              )}
            />
          </div>
        </div>

        {/* 일정 공지 */}
        <div className="flex items-start gap-4">
          <label
            htmlFor="schedule-form-schedule-notice"
            className="min-w-[120px] shrink-0 text-body-1"
          >
            일정 공지
          </label>
          <div className="min-w-0 flex-1">
            <Controller
              control={form.control}
              name="scheduleNotice"
              render={({ field }) => (
                <Textarea
                  id="schedule-form-schedule-notice"
                  placeholder="행사 참가자 모두에게 공유할 내용을 입력해 주세요."
                  value={field.value}
                  onChange={field.onChange}
                  onBlur={field.onBlur}
                  maxLength={NOTICE_MAX_LENGTH}
                  showCharCount
                  className="min-h-[120px]"
                />
              )}
            />
          </div>
        </div>
      </div>
    </Popup>
  )
}
ScheduleFormModal.displayName = 'ScheduleFormModal'
