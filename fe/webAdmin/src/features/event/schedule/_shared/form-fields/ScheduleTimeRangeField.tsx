import { useId, useMemo } from 'react'
import {
  type Control,
  Controller,
  type FieldError as RHFFieldError,
  type FieldPath,
  type FieldValues,
  useWatch,
} from 'react-hook-form'

import type { ScheduleTimeRangeValues } from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { SelectBox } from '@/shared/components/combobox'
import {
  HOUR_OPTIONS_WITH_UNIT,
  minuteFiveStepUnitOptionsWithStoredValue,
} from '@/shared/constants/timeOptions'
import { fieldErrorId, getFieldErrors } from '@/shared/lib/fieldErrorUtils'
import { FieldError } from '@/shared/ui/field'

type ScheduleTimeRangeFieldKey = keyof ScheduleTimeRangeValues

const fieldPath = (prefix: string, key: ScheduleTimeRangeFieldKey) =>
  prefix ? (`${prefix}${key}` as const) : key

export type ScheduleTimeRangeFieldProps<T extends FieldValues = FieldValues> = {
  control: Control<T>
  /** RHF 경로 접두 — 예: `blocks.0.` (없으면 루트 필드) */
  namePrefix?: string
  disabled?: boolean
  /** Select 변경 직후 호출 (cross-field re-trigger 등) */
  onAfterChange?: () => void
  /** `errors.startHour` 또는 `errors.blocks?.[i]?.startHour` */
  startHourError?: RHFFieldError
  showLabel?: boolean
  showFieldError?: boolean
}

export const ScheduleTimeRangeField = <T extends FieldValues = FieldValues>({
  control,
  namePrefix = '',
  disabled = false,
  onAfterChange,
  startHourError,
  showLabel = true,
  showFieldError = true,
}: ScheduleTimeRangeFieldProps<T>) => {
  const startMinuteName = fieldPath(namePrefix, 'startMinute')
  const endMinuteName = fieldPath(namePrefix, 'endMinute')
  const startHourId = `${namePrefix || 'root'}-startHour`
  const fieldIdPrefix = useId()

  const startMinuteRaw = useWatch({ control, name: startMinuteName as FieldPath<T> })
  const endMinuteRaw = useWatch({ control, name: endMinuteName as FieldPath<T> })
  const startMinuteWatched = typeof startMinuteRaw === 'string' ? startMinuteRaw : ''
  const endMinuteWatched = typeof endMinuteRaw === 'string' ? endMinuteRaw : ''

  const startMinuteItems = useMemo(
    () => minuteFiveStepUnitOptionsWithStoredValue(startMinuteWatched),
    [startMinuteWatched],
  )
  const endMinuteItems = useMemo(
    () => minuteFiveStepUnitOptionsWithStoredValue(endMinuteWatched),
    [endMinuteWatched],
  )

  const handleChange = (onChange: (value: string) => void) => (value: string) => {
    onChange(value)
    onAfterChange?.()
  }

  const inputs = (
    <div className="flex items-center gap-2">
      <div className="flex flex-1 items-center gap-2">
        <Controller
          control={control}
          name={fieldPath(namePrefix, 'startHour') as FieldPath<T>}
          render={({ field }) => (
            <SelectBox
              id={startHourId}
              listboxId={`${fieldIdPrefix}-start-hour-listbox`}
              items={HOUR_OPTIONS_WITH_UNIT}
              value={field.value}
              onChange={onAfterChange ? handleChange(field.onChange) : field.onChange}
              placeholder="시"
              width="w-full"
              disabled={disabled}
            />
          )}
        />
        <Controller
          control={control}
          name={fieldPath(namePrefix, 'startMinute') as FieldPath<T>}
          render={({ field }) => (
            <SelectBox
              listboxId={`${fieldIdPrefix}-start-minute-listbox`}
              items={startMinuteItems}
              value={field.value}
              onChange={onAfterChange ? handleChange(field.onChange) : field.onChange}
              placeholder="분"
              width="w-full"
              disabled={disabled}
            />
          )}
        />
      </div>
      <span className="ml-1 mr-1 text-body-1 text-gray-3">~</span>
      <div className="flex flex-1 items-center gap-2">
        <Controller
          control={control}
          name={fieldPath(namePrefix, 'endHour') as FieldPath<T>}
          render={({ field }) => (
            <SelectBox
              listboxId={`${fieldIdPrefix}-end-hour-listbox`}
              items={HOUR_OPTIONS_WITH_UNIT}
              value={field.value}
              onChange={onAfterChange ? handleChange(field.onChange) : field.onChange}
              placeholder="시"
              width="w-full"
              disabled={disabled}
            />
          )}
        />
        <Controller
          control={control}
          name={fieldPath(namePrefix, 'endMinute') as FieldPath<T>}
          render={({ field }) => (
            <SelectBox
              listboxId={`${fieldIdPrefix}-end-minute-listbox`}
              items={endMinuteItems}
              value={field.value}
              onChange={onAfterChange ? handleChange(field.onChange) : field.onChange}
              placeholder="분"
              width="w-full"
              disabled={disabled}
            />
          )}
        />
      </div>
    </div>
  )

  if (!showLabel) {
    return inputs
  }

  return (
    <div className="flex items-start gap-4">
      <label htmlFor={startHourId} className="min-w-[120px] shrink-0 text-body-1">시간</label>
      <div className="min-w-0 flex-1">
        {inputs}
        {showFieldError && startHourError ? (
          <FieldError id={fieldErrorId('startHour')} className="mt-1 text-body-5" errors={getFieldErrors(startHourError)} />
        ) : null}
      </div>
    </div>
  )
}

