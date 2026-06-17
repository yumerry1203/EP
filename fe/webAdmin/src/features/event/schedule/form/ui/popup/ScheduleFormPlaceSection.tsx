import { type Control, Controller, type FieldErrors } from 'react-hook-form'

import { SchedulePlaceInputBlock } from '@/features/event/schedule/_shared/form-fields/SchedulePlaceInputBlock'
import { type ScheduleFormValues } from '@/features/event/schedule/form/scheduleFormSchema'
import type { ScheduleFormModalProps } from '@/features/event/schedule/types'
import { type GooglePlaceResolvedPayload } from '@/shared/components/GooglePlaceInput'
import { fieldErrorId, getFieldErrors } from '@/shared/lib/fieldErrorUtils'
import { FieldError } from '@/shared/ui/field'

interface ScheduleFormPlaceSectionProps {
  moveType: boolean
  control: Control<ScheduleFormValues>
  errors: FieldErrors<ScheduleFormValues>
  inputKey: number
  isEditMode: boolean
  initialData: ScheduleFormModalProps['initialData']
  hasDepartureCoords: boolean
  hasArrivalCoords: boolean
  departurePlaceGuideWatched: string
  arrivalPlaceGuideWatched: string
  onDepartureMapGuideChange: (val: string) => void
  onArrivalMapGuideChange: (val: string) => void
  departureInputType: 'map' | 'text'
  onDepartureInputTypeChange: (v: 'map' | 'text') => void
  onDeparturePlaceResolved: (v: GooglePlaceResolvedPayload | null) => void
  destinationInputType: 'map' | 'text'
  onDestinationInputTypeChange: (v: 'map' | 'text') => void
  onArrivalPlaceResolved: (v: GooglePlaceResolvedPayload | null) => void
  onPlaceResolved: (v: GooglePlaceResolvedPayload | null) => void
  placeInputType: 'map' | 'text'
  onPlaceInputTypeChange: (v: 'map' | 'text') => void
}

/** 출발지+도착지(이동 일정) / 장소(그 외) 필드 — ScheduleFormModal 전용 서브컴포넌트 */
export const ScheduleFormPlaceSection = ({
  moveType,
  control,
  errors,
  inputKey,
  isEditMode,
  initialData,
  hasDepartureCoords,
  hasArrivalCoords,
  departurePlaceGuideWatched,
  arrivalPlaceGuideWatched,
  onDepartureMapGuideChange,
  onArrivalMapGuideChange,
  departureInputType,
  onDepartureInputTypeChange,
  onDeparturePlaceResolved,
  destinationInputType,
  onDestinationInputTypeChange,
  onArrivalPlaceResolved,
  onPlaceResolved,
  placeInputType,
  onPlaceInputTypeChange,
}: ScheduleFormPlaceSectionProps) => {
  if (moveType) {
    return (
      <>
        <div
          role="group"
          aria-labelledby="schedule-place-departure-label"
          className="flex items-start gap-4"
        >
          <label id="schedule-place-departure-label" className="min-w-[120px] shrink-0 text-body-1">
            출발지
          </label>
          <div className="min-w-0 flex-1">
            <Controller
              control={control}
              name="departure"
              render={({ field }) => (
                <SchedulePlaceInputBlock
                  key={`dep-${inputKey}`}
                  inputMode={departureInputType}
                  onInputModeChange={onDepartureInputTypeChange}
                  value={field.value}
                  onValueChange={field.onChange}
                  onPlaceResolved={onDeparturePlaceResolved}
                  onPlaceCleared={() => onDeparturePlaceResolved(null)}
                  mapGuideValue={departurePlaceGuideWatched}
                  onMapGuideChange={onDepartureMapGuideChange}
                  autoResolveFromValue={isEditMode && !hasDepartureCoords}
                  initialCoordinates={
                    initialData?.departureLatitude != null &&
                    initialData?.departureLongitude != null
                      ? {
                          lat: initialData.departureLatitude,
                          lng: initialData.departureLongitude,
                        }
                      : undefined
                  }
                  mapPlaceholder="출발지를 검색해 주세요."
                  textPlaceholder="출발지명을 입력해 주세요."
                />
              )}
            />
            <FieldError
              id={fieldErrorId('departure')}
              className="mt-1 text-body-5"
              errors={getFieldErrors(errors.departure)}
            />
          </div>
        </div>
        <div
          role="group"
          aria-labelledby="schedule-place-arrival-label"
          className="flex items-start gap-4"
        >
          <label id="schedule-place-arrival-label" className="min-w-[120px] shrink-0 text-body-1">
            도착지
          </label>
          <div className="min-w-0 flex-1">
            <Controller
              control={control}
              name="destination"
              render={({ field }) => (
                <SchedulePlaceInputBlock
                  key={`dst-${inputKey}`}
                  inputMode={destinationInputType}
                  onInputModeChange={onDestinationInputTypeChange}
                  value={field.value}
                  onValueChange={field.onChange}
                  onPlaceResolved={onArrivalPlaceResolved}
                  onPlaceCleared={() => onArrivalPlaceResolved(null)}
                  mapGuideValue={arrivalPlaceGuideWatched}
                  onMapGuideChange={onArrivalMapGuideChange}
                  autoResolveFromValue={isEditMode && !hasArrivalCoords}
                  initialCoordinates={
                    initialData?.arrivalLatitude != null && initialData?.arrivalLongitude != null
                      ? {
                          lat: initialData.arrivalLatitude,
                          lng: initialData.arrivalLongitude,
                        }
                      : undefined
                  }
                  mapPlaceholder="도착지를 검색해 주세요."
                  textPlaceholder="도착지명을 입력해 주세요."
                />
              )}
            />
            <FieldError
              id={fieldErrorId('destination')}
              className="mt-1 text-body-5"
              errors={getFieldErrors(errors.destination)}
            />
          </div>
        </div>
      </>
    )
  }

  return (
    <div
      role="group"
      aria-labelledby="schedule-place-place-label"
      className="flex items-start gap-4"
    >
      <label id="schedule-place-place-label" className="min-w-[120px] shrink-0 text-body-1">
        장소
      </label>
      <div className="min-w-0 flex-1">
        <Controller
          control={control}
          name="place"
          render={({ field }) => (
            <SchedulePlaceInputBlock
              key={`plc-${inputKey}`}
              inputMode={placeInputType}
              onInputModeChange={onPlaceInputTypeChange}
              value={field.value}
              onValueChange={field.onChange}
              onPlaceResolved={onPlaceResolved}
              onPlaceCleared={() => onPlaceResolved(null)}
              mapGuideValue={departurePlaceGuideWatched}
              onMapGuideChange={onDepartureMapGuideChange}
              autoResolveFromValue={isEditMode && !hasDepartureCoords}
              initialCoordinates={
                initialData?.departureLatitude != null && initialData?.departureLongitude != null
                  ? {
                      lat: initialData.departureLatitude,
                      lng: initialData.departureLongitude,
                    }
                  : undefined
              }
            />
          )}
        />
        <FieldError
          id={fieldErrorId('place')}
          className="mt-1 text-body-5"
          errors={getFieldErrors(errors.place)}
        />
      </div>
    </div>
  )
}
ScheduleFormPlaceSection.displayName = 'ScheduleFormPlaceSection'
