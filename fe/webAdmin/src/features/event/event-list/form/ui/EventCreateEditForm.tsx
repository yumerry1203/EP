import { startOfDay } from 'date-fns'
import { Plus } from 'lucide-react'
import { useMemo } from 'react'
import { Controller, useFieldArray, useFormContext, useWatch } from 'react-hook-form'

import { DatePicker } from '@/shared/components/date-picker'
import { DateRangePicker } from '@/shared/components/date-range-picker'
import { GooglePlaceInput } from '@/shared/components/GooglePlaceInput'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { FieldError } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { InputTel } from '@/shared/ui/input-tel'
import { Textarea } from '@/shared/ui/textarea'
import { Tooltip, TooltipContent } from '@/shared/ui/tooltip'

import { MAX_STAFF } from '../../types'
import { EVENT_TITLE_MAX, type EventCreateEditFormValues } from '../eventCreateEditSchema'

const LABEL_COL = 'w-[120px] shrink-0 text-body-1 text-foreground'
const FIELD_COL = 'min-w-0 flex-1'

interface EventCreateEditFormProps {
  /** 수정 모드일 때만 자동 위치 해석 활성 */
  autoResolveLocationFromValue?: boolean
}

export const EventCreateEditForm = ({
  autoResolveLocationFromValue = false,
}: EventCreateEditFormProps) => {
  const form = useFormContext<EventCreateEditFormValues>()
  const { control, formState, setValue, getValues, trigger } = form
  const { errors } = formState

  const staffFields = useFieldArray({ control, name: 'staffContactList' })

  const minSelectableDate = useMemo(() => startOfDay(new Date()), [])

  const startDate = useWatch({ control, name: 'startDate' })
  const endDate = useWatch({ control, name: 'endDate' })
  const eventDateRangeValue = useMemo(
    () => ({ from: startDate, to: endDate }),
    [startDate, endDate],
  )

  const handleAddStaff = () => {
    if (staffFields.fields.length >= MAX_STAFF) return
    staffFields.append({ contactName: '', contactNumber: '' })
  }

  const handleNoticeFocus = () => {
    const current = getValues('eventDescription')
    if (current.trim().length === 0) {
      setValue('eventDescription', '• ', { shouldDirty: true })
    }
  }

  const handleNoticeKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key !== 'Enter' || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    const textarea = e.currentTarget
    const value = getValues('eventDescription')
    const start = textarea.selectionStart ?? value.length
    const end = textarea.selectionEnd ?? value.length
    const before = value.slice(0, start)
    const after = value.slice(end)
    const nextValue = `${before}\n• ${after}`
    const nextCursor = start + 3
    setValue('eventDescription', nextValue, { shouldDirty: true })
    requestAnimationFrame(() => {
      textarea.setSelectionRange(nextCursor, nextCursor)
    })
  }

  return (
    <div className="mb-4 flex flex-col gap-5">
      <div className="flex items-start gap-4">
        <div className={LABEL_COL}>행사 제목</div>
        <div className={`${FIELD_COL} flex flex-col gap-1`}>
          <Controller
            control={control}
            name="eventTitle"
            render={({ field, fieldState }) => (
              <Input
                type="text"
                maxLength={EVENT_TITLE_MAX}
                placeholder={`행사 제목을 입력해 주세요. (최대 ${EVENT_TITLE_MAX}자)`}
                error={hasFieldError(fieldState.error) || hasFieldError(errors.eventTitle)}
                aria-invalid={
                  !!(hasFieldError(fieldState.error) || hasFieldError(errors.eventTitle))
                }
                aria-describedby={fieldErrorId(
                  'eventTitle',
                  hasFieldError(fieldState.error) || hasFieldError(errors.eventTitle)
                )}
                value={field.value}
                onChange={field.onChange}
                onBlur={field.onBlur}
                ref={field.ref}
              />
            )}
          />
          <FieldError id={fieldErrorId('eventTitle')} className="mt-1 text-body-5" errors={getFieldErrors(errors.eventTitle)} />
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className={LABEL_COL}>행사 일정</div>
        <div className={`${FIELD_COL} flex flex-col gap-1`}>
          <DateRangePicker
            error={hasFieldError(errors.startDate) || hasFieldError(errors.endDate)}
            value={eventDateRangeValue}
            minDate={minSelectableDate}
            onChange={(next) => {
              setValue('startDate', next?.from, { shouldDirty: true, shouldValidate: true })
              setValue('endDate', next?.to, { shouldDirty: true, shouldValidate: true })
              void trigger(['startDate', 'endDate'])
            }}
          />
          <FieldError
            id={fieldErrorId('startDate')}
            className="mt-1 text-body-5"
            errors={[...getFieldErrors(errors.startDate), ...getFieldErrors(errors.endDate)]}
          />
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className={`${LABEL_COL} flex items-center gap-1`}>
          <span className="leading-tight">행사 마감일</span>
          <Tooltip>
            <TooltipContent className="max-w-[360px]" side="bottom" align="start">
              <ul className="list-disc space-y-2 pl-4">
                <li>해당 설정일 00시에 마감됩니다.</li>
                <li>
                  행사 마감 시 앱 내 옵션 일정 선택, 참석 여부 변경이 차단되며, 객실 배정이 확정 처리됩니다.
                </li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className={FIELD_COL}>
          <Controller
            control={control}
            name="eventDeadlineDate"
            render={({ field, fieldState }) => (
              <DatePicker
                error={hasFieldError(fieldState.error)}
                value={field.value}
                minDate={minSelectableDate}
                onChange={(d) => field.onChange(d)}
                onBlur={field.onBlur}
              />
            )}
          />
          <FieldError id={fieldErrorId('eventDeadlineDate')} className="mt-1 text-body-5" errors={getFieldErrors(errors.eventDeadlineDate)} />
        </div>
      </div>

      <div className="flex gap-4 items-start">
        <div className={LABEL_COL}>메인 행사 위치</div>
        <div className={`${FIELD_COL} flex flex-col gap-1`}>
          <Controller
            control={control}
            name="eventLocation"
            render={({ field, fieldState }) => (
              <GooglePlaceInput
                error={
                  hasFieldError(fieldState.error) ||
                  hasFieldError(errors.placeLatitude) ||
                  hasFieldError(errors.eventLocation)
                }
                mapPreviewWrapperClassName="h-[180px]"
                value={field.value}
                autoResolveFromValue={autoResolveLocationFromValue}
                onBlur={field.onBlur}
                onChangeValue={(v) => field.onChange(v)}
                onPlaceResolved={(place) => {
                  setValue('placeId', place.placeId, { shouldDirty: true, shouldValidate: true })
                  setValue('placeLatitude', place.latitude, { shouldDirty: true, shouldValidate: true })
                  setValue('placeLongitude', place.longitude, { shouldDirty: true, shouldValidate: true })
                  setValue('country', place.country || undefined, { shouldDirty: true, shouldValidate: true })
                  setValue('areaLevel1', place.areaLevel1 || undefined, { shouldDirty: true, shouldValidate: true })
                }}
                onPlaceCleared={() => {
                  setValue('placeId', undefined, { shouldDirty: true, shouldValidate: true })
                  setValue('placeLatitude', 0, { shouldDirty: true, shouldValidate: true })
                  setValue('placeLongitude', 0, { shouldDirty: true, shouldValidate: true })
                  setValue('country', undefined, { shouldDirty: true, shouldValidate: true })
                  setValue('areaLevel1', undefined, { shouldDirty: true, shouldValidate: true })
                }}
                placeholder="행사 위치를 검색해 주세요."
              />
            )}
          />
          <FieldError
            id={fieldErrorId('eventLocation')}
            className="mt-1 text-body-5"
            errors={[
              ...getFieldErrors(errors.eventLocation),
              ...getFieldErrors(errors.placeLatitude),
              ...getFieldErrors(errors.country),
              ...getFieldErrors(errors.areaLevel1),
            ]}
          />
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className={`${LABEL_COL} pt-2 leading-snug`}>
          행사 운영자(Staff) 연락처
        </div>
        <div className={`${FIELD_COL} flex flex-col gap-2`}>
          <div className="flex justify-end">
            <Button
              type="button"
              variant="secondary"
              onClick={handleAddStaff}
              disabled={staffFields.fields.length >= MAX_STAFF}
            >
              <Plus className="mr-2 h-4 w-4" />
              담당자 추가
            </Button>
          </div>
          {staffFields.fields.map((_row, index) => {
            const nameError = errors.staffContactList?.[index]?.contactName
            const phoneError = errors.staffContactList?.[index]?.contactNumber
            return (
              <div key={_row.id} className="flex min-w-0 w-full items-start gap-2">
                <div className="w-[160px] shrink-0">
                  <Controller
                    control={control}
                    name={`staffContactList.${index}.contactName`}
                    render={({ field }) => (
                      <Input
                        type="text"
                        maxLength={7}
                        placeholder="담당자명 입력"
                        error={hasFieldError(nameError)}
                        aria-invalid={hasFieldError(nameError)}
                        aria-describedby={fieldErrorId(
                          `staffContactList.${index}.contactName`,
                          hasFieldError(nameError)
                        )}
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={() => {
                          field.onBlur()
                          void trigger(`staffContactList.${index}.contactName`)
                        }}
                        ref={field.ref}
                        className="w-full"
                      />
                    )}
                  />
                  <FieldError id={fieldErrorId(`staffContactList.${index}.contactName`)} className="mt-1 text-body-5" errors={getFieldErrors(nameError)} />
                </div>
                <div className="min-w-0 flex-1">
                  <Controller
                    control={control}
                    name={`staffContactList.${index}.contactNumber`}
                    render={({ field }) => (
                      <InputTel
                        ref={field.ref}
                        value={field.value}
                        placeholder="담당자 연락처 입력"
                        className="w-full"
                        error={hasFieldError(phoneError)}
                        aria-invalid={hasFieldError(phoneError)}
                        aria-describedby={fieldErrorId(
                          `staffContactList.${index}.contactNumber`,
                          hasFieldError(phoneError)
                        )}
                        onChange={field.onChange}
                        onBlur={() => {
                          field.onBlur()
                          void trigger(`staffContactList.${index}.contactNumber`)
                        }}
                      />
                    )}
                  />
                  <FieldError id={fieldErrorId(`staffContactList.${index}.contactNumber`)} className="mt-1 text-body-5" errors={getFieldErrors(phoneError)} />
                </div>
                {index > 0 ? (
                  <Button
                    type="button"
                    variant="ghost"
                    className="mt-3 h-8 w-8 shrink-0 p-0"
                    aria-label="담당자 삭제"
                    onClick={() => staffFields.remove(index)}
                  >
                    <img src="/images/common/icon_trash.svg" alt="" className="h-8 w-8" />
                  </Button>
                ) : null}
              </div>
            )
          })}
          <p className="text-body-5 text-gray-2 mt-1">
            * 처음 입력한 연락처는 주요 안내 채널에 사용되니 정확히 입력해 주세요.
          </p>
        </div>
      </div>

      <div className="flex items-start gap-4">
        <div className={`${LABEL_COL} flex items-center gap-1 pt-2`}>
          <span className="leading-tight">행사 안내사항 (선택)</span>
          <Tooltip>
            <TooltipContent className="max-w-[420px]" side="bottom" align="start">
              <ul className="list-disc space-y-2 pl-1">
                <li>
                  원활한 행사를 위해 아래 내용을 포함하여 작성해 주세요.
                  <ul className="space-y-2 pl-1">
                    <li>- 준비물 및 복장: 필수 준비물, 권장 복장 규정</li>
                    <li>- 행사 구성: 포함/불포함 사항, 활동 강도 안내</li>
                    <li>- 운영 기준: 최소/최대 인원, 우천 시 취소/변경 규정</li>
                    <li>
                      - 소통 채널: 행사 참가 전후 소통 도구
                      <br />
                      (실시간 상황 전달 : 오픈채팅방, 변경사항 안내 : EF 어플 등)
                    </li>
                  </ul>
                </li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </div>
        <div className={FIELD_COL}>
          <Controller
            control={control}
            name="eventDescription"
            render={({ field }) => (
              <Textarea
                placeholder="기본적인 안내사항을 입력해 주세요."
                value={field.value}
                onChange={(e) => field.onChange(e.target.value)}
                onFocus={handleNoticeFocus}
                onKeyDown={handleNoticeKeyDown}
                className="h-[152px]"
              />
            )}
          />
        </div>
      </div>

      <div className="flex items-center gap-4">
        <div className={LABEL_COL}>추가 설정</div>
        <div className={`${FIELD_COL} flex flex-wrap items-center gap-2`}>
          <Controller
            control={control}
            name="collectUniform"
            render={({ field }) => (
              <Checkbox
                id="terms"
                checked={field.value}
                onCheckedChange={(c) => field.onChange(!!c)}
              />
            )}
          />
          <label
            htmlFor="terms"
            className="text-body-2 text-gray-3 flex cursor-pointer items-center gap-2"
          >
            단체복 정보 수집하기
          </label>
          <Tooltip>
            <TooltipContent className="max-w-[360px]" side="bottom" align="start">
              <ul className="list-disc space-y-2 pl-4">
                <li>
                  체크하면 일정 관리 메뉴에서 단체복 설정 기능이 노출되며, 참가자의 단체복 사이즈를 수집할 수 있습니다.
                </li>
                <li>
                  단, 이미 단체복 수집을 설정한 행사에서 참가자를 초대한 경우에는 설정을 해제할 수 없습니다.
                </li>
              </ul>
            </TooltipContent>
          </Tooltip>
        </div>
      </div>
    </div>
  )
}

EventCreateEditForm.displayName = 'EventCreateEditForm'
