import { getCodeIcon } from '@repo/icons/map'
import { Plus } from 'lucide-react'
import { type Dispatch, type SetStateAction } from 'react'
import { Controller, type FieldArrayWithId, type UseFormReturn } from 'react-hook-form'

import { SchedulePlaceInputBlock } from '@/features/event/schedule/_shared/form-fields/SchedulePlaceInputBlock'
import { ScheduleTimeRangeField } from '@/features/event/schedule/_shared/form-fields/ScheduleTimeRangeField'
import { isMoveScheduleType, NOTICE_MAX_LENGTH } from '@/features/event/schedule/constants'
import {
  type BlockResolvedState,
  type OptionScheduleItemFormValues,
} from '@/features/event/schedule/option-schedule/optionScheduleItemFormModel'
import { formatScheduleDateLabel } from '@/features/event/schedule/schedule.utils'
import type { ScheduleDate } from '@/features/event/schedule/types'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Checkbox } from '@/shared/ui/checkbox'
import { Input } from '@/shared/ui/input'
import { InputNumber } from '@/shared/ui/input-number'
import { Textarea } from '@/shared/ui/textarea'

interface OptionScheduleItemFormBodyProps {
  form: UseFormReturn<OptionScheduleItemFormValues>
  fields: FieldArrayWithId<OptionScheduleItemFormValues, 'blocks', 'id'>[]
  watchedBlocks: OptionScheduleItemFormValues['blocks']
  setResolvedStates: Dispatch<SetStateAction<BlockResolvedState[]>>
  scheduleTypeOptions: readonly { value: string; label: string }[]
  selectedDate?: ScheduleDate
  onAddBlock: () => void
  onRemoveBlock: (index: number) => void
  /** label/input id 접두사 (라벨-입력 a11y 연결) */
  idPrefix: string
  /** 데이터 로딩 등으로 입력 비활성 */
  disabled?: boolean
  /** 초기값(value)으로 좌표 자동 resolve — 수정 모달처럼 기존 값 로드 시 사용 */
  autoResolveFromValue?: boolean
  /** 첫 장소 블록의 삭제 버튼 숨김 (등록 모달 동작) */
  hideFirstBlockRemove?: boolean
  /** 상단 "불러오는 중…" 표시 */
  showLoadingIndicator?: boolean
}

/**
 * 옵션일정 아이템(등록·수정) 폼 본문 — 옵션명·날짜·정원 + 장소 블록 리스트.
 * AddOptionScheduleModal·EditOptionScheduleItemModal 공유(중복 제거). 차이는 props 로 흡수.
 */
export const OptionScheduleItemFormBody = ({
  form,
  fields,
  watchedBlocks,
  setResolvedStates,
  scheduleTypeOptions,
  selectedDate,
  onAddBlock,
  onRemoveBlock,
  idPrefix,
  disabled = false,
  autoResolveFromValue = false,
  hideFirstBlockRemove = false,
  showLoadingIndicator = false,
}: OptionScheduleItemFormBodyProps) => {
  const unlimitedCapacity = form.watch('unlimitedCapacity')

  return (
    <div className="w-full pb-4">
      {showLoadingIndicator && (
        <div className="mb-6 text-center text-body-2 text-gray-3">불러오는 중…</div>
      )}

      <div className="space-y-6 mb-10 mt-6">
        <div className="flex items-center gap-4">
          <label htmlFor={`${idPrefix}-title`} className="min-w-[120px] text-body-1">
            옵션명
          </label>
          <Input
            id={`${idPrefix}-title`}
            placeholder="일정 제목을 입력해 주세요. (최대 20자)"
            maxLength={20}
            disabled={disabled}
            {...form.register('title')}
          />
        </div>

        <div className="flex items-center gap-4">
          <label htmlFor={`${idPrefix}-date`} className="min-w-[120px] text-body-1">
            날짜
          </label>
          <Input
            id={`${idPrefix}-date`}
            value={selectedDate ? formatScheduleDateLabel(selectedDate) : ''}
            readOnly
          />
        </div>

        <div className="flex min-w-0 items-center gap-4">
          <label htmlFor={`${idPrefix}-max-participants`} className="shrink-0 min-w-[120px] text-body-1">
            정원 수
          </label>
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <Controller
              control={form.control}
              name="maxParticipants"
              render={({ field: f }) => (
                <InputNumber
                  id={`${idPrefix}-max-participants`}
                  placeholder="숫자를 입력해 주세요."
                  value={f.value}
                  onChange={f.onChange}
                  disabled={unlimitedCapacity || disabled}
                  className="min-w-0 flex-1"
                />
              )}
            />
            <div className="flex shrink-0 items-center">
              <span className="shrink-0 text-body-2 text-gray-3">명</span>
              <span className="mx-8 h-4 w-px shrink-0 bg-input" aria-hidden />
              <div className="flex shrink-0 items-center gap-2">
                <Controller
                  control={form.control}
                  name="unlimitedCapacity"
                  render={({ field: f }) => (
                    <Checkbox
                      id={`${idPrefix}-unlimited-capacity`}
                      checked={f.value}
                      disabled={disabled}
                      onCheckedChange={(c) => {
                        const on = c === true
                        f.onChange(on)
                        if (on)
                          form.setValue('maxParticipants', '', {
                            shouldDirty: true,
                            shouldValidate: true,
                          })
                      }}
                    />
                  )}
                />
                <label
                  htmlFor={`${idPrefix}-unlimited-capacity`}
                  className="cursor-pointer whitespace-nowrap text-body-2 text-gray-3"
                >
                  제한 없음
                </label>
              </div>
            </div>
          </div>
        </div>
      </div>

      {fields.map((field, index) => {
        const block = watchedBlocks[index]
        if (!block) return null
        const moveType = isMoveScheduleType(block.scheduleType)
        const showRemove = !hideFirstBlockRemove || index > 0
        return (
          <div
            key={field.id}
            className="space-y-6 rounded-xl border border-input bg-background p-7 mt-4"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-body-1 font-medium text-foreground">장소 ({index + 1})</span>
              {showRemove && (
                <Button variant="muted" disabled={disabled} onClick={() => onRemoveBlock(index)}>
                  <img src="/images/common/icon_trash.svg" alt="" className="h-5 w-5 mr-1" />
                  삭제
                </Button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <label className="min-w-[120px] text-body-1">시간</label>
              <div className="min-w-0 flex-1">
                <ScheduleTimeRangeField
                  control={form.control}
                  namePrefix={`blocks.${index}.`}
                  showLabel={false}
                  showFieldError={false} // 블록 시간 유효성은 submit 비활성화로만 처리. 인라인 에러 미표시(기획)
                />
              </div>
            </div>

            <div className="flex items-center gap-4">
              <label id={`${idPrefix}-block-${index}-type-label`} className="min-w-[120px] text-body-1">
                유형
              </label>
              <div
                role="group"
                aria-labelledby={`${idPrefix}-block-${index}-type-label`}
                className="flex-1"
              >
                <Controller
                  control={form.control}
                  name={`blocks.${index}.scheduleType`}
                  render={({ field: f }) => (
                    <div className="flex flex-wrap gap-2">
                      {scheduleTypeOptions.map((option) => {
                        const isSelected = f.value === option.value
                        const TypeIcon = getCodeIcon('SCHEDULE_TYPE', option.value.toUpperCase())
                        return (
                          <Button
                            key={option.value}
                            type="button"
                            variant={isSelected ? 'outline' : 'ghost'}
                            disabled={disabled}
                            onClick={() => f.onChange(option.value)}
                            className={cn(
                              'flex h-10 w-20 shrink-0 items-center justify-center gap-1 rounded-full px-2 font-normal',
                              !isSelected && 'border border-input',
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
              </div>
            </div>

            {moveType ? (
              <>
                <div
                  role="group"
                  aria-labelledby={`${idPrefix}-block-${index}-departure-label`}
                  className="flex items-start gap-4"
                >
                  <label
                    id={`${idPrefix}-block-${index}-departure-label`}
                    className="min-w-[120px] text-body-1"
                  >
                    출발지
                  </label>
                  <SchedulePlaceInputBlock
                    inputMode={block.departureInputType}
                    onInputModeChange={(mode) =>
                      form.setValue(`blocks.${index}.departureInputType`, mode, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    value={block.departure}
                    onValueChange={(v) =>
                      form.setValue(`blocks.${index}.departure`, v, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    onPlaceResolved={(p) =>
                      setResolvedStates((prev) => {
                        const next = [...prev]
                        next[index] = { ...next[index], departurePlaceResolved: p }
                        return next
                      })
                    }
                    onPlaceCleared={() =>
                      setResolvedStates((prev) => {
                        const next = [...prev]
                        next[index] = { ...next[index], departurePlaceResolved: null }
                        return next
                      })
                    }
                    showMapGuide={false}
                    autoResolveFromValue={autoResolveFromValue}
                    mapPlaceholder="출발지를 검색해 주세요."
                    textPlaceholder="출발지명을 입력해 주세요."
                  />
                </div>
                <div
                  role="group"
                  aria-labelledby={`${idPrefix}-block-${index}-arrival-label`}
                  className="flex items-start gap-4"
                >
                  <label
                    id={`${idPrefix}-block-${index}-arrival-label`}
                    className="min-w-[120px] text-body-1"
                  >
                    도착지
                  </label>
                  <SchedulePlaceInputBlock
                    inputMode={block.destinationInputType}
                    onInputModeChange={(mode) =>
                      form.setValue(`blocks.${index}.destinationInputType`, mode, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    value={block.destination}
                    onValueChange={(v) =>
                      form.setValue(`blocks.${index}.destination`, v, {
                        shouldDirty: true,
                        shouldValidate: true,
                      })
                    }
                    onPlaceResolved={(p) =>
                      setResolvedStates((prev) => {
                        const next = [...prev]
                        next[index] = { ...next[index], arrivalPlaceResolved: p }
                        return next
                      })
                    }
                    onPlaceCleared={() =>
                      setResolvedStates((prev) => {
                        const next = [...prev]
                        next[index] = { ...next[index], arrivalPlaceResolved: null }
                        return next
                      })
                    }
                    mapGuideValue={block.placeGuide}
                    onMapGuideChange={(v) =>
                      form.setValue(`blocks.${index}.placeGuide`, v, { shouldDirty: true })
                    }
                    autoResolveFromValue={autoResolveFromValue}
                    mapPlaceholder="도착지를 검색해 주세요."
                    textPlaceholder="도착지명을 입력해 주세요."
                  />
                </div>
              </>
            ) : (
              <div
                role="group"
                aria-labelledby={`${idPrefix}-block-${index}-place-label`}
                className="flex items-start gap-4"
              >
                <label
                  id={`${idPrefix}-block-${index}-place-label`}
                  className="min-w-[120px] text-body-1"
                >
                  장소
                </label>
                <SchedulePlaceInputBlock
                  inputMode={block.destinationInputType}
                  onInputModeChange={(mode) =>
                    form.setValue(`blocks.${index}.destinationInputType`, mode, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  value={block.place}
                  onValueChange={(v) =>
                    form.setValue(`blocks.${index}.place`, v, {
                      shouldDirty: true,
                      shouldValidate: true,
                    })
                  }
                  onPlaceResolved={(p) =>
                    setResolvedStates((prev) => {
                      const next = [...prev]
                      next[index] = { ...next[index], placeResolved: p }
                      return next
                    })
                  }
                  onPlaceCleared={() =>
                    setResolvedStates((prev) => {
                      const next = [...prev]
                      next[index] = { ...next[index], placeResolved: null }
                      return next
                    })
                  }
                  mapGuideValue={block.placeGuide}
                  onMapGuideChange={(v) =>
                    form.setValue(`blocks.${index}.placeGuide`, v, { shouldDirty: true })
                  }
                  autoResolveFromValue={autoResolveFromValue}
                  mapPlaceholder="장소를 검색해 주세요."
                  textPlaceholder="장소명을 입력해 주세요."
                />
              </div>
            )}

            <div className="flex items-start gap-4">
              <label
                htmlFor={`${idPrefix}-block-${index}-operator-notice`}
                className="min-w-[120px] shrink-0 pt-5 text-body-1"
              >
                운영자 공지
              </label>
              <div className="min-w-0 flex-1">
                <Controller
                  control={form.control}
                  name={`blocks.${index}.operatorNotice`}
                  render={({ field: f }) => (
                    <Textarea
                      id={`${idPrefix}-block-${index}-operator-notice`}
                      placeholder="행사 운영자에게 공유할 내용을 입력해 주세요."
                      value={f.value}
                      onChange={(e) => f.onChange(e.target.value)}
                      maxLength={NOTICE_MAX_LENGTH}
                      showCharCount
                      className="min-h-[120px]"
                    />
                  )}
                />
              </div>
            </div>

            <div className="flex items-start gap-4">
              <label
                htmlFor={`${idPrefix}-block-${index}-schedule-notice`}
                className="min-w-[120px] shrink-0 pt-5 text-body-1"
              >
                일정 공지
              </label>
              <div className="min-w-0 flex-1">
                <Controller
                  control={form.control}
                  name={`blocks.${index}.scheduleNotice`}
                  render={({ field: f }) => (
                    <Textarea
                      id={`${idPrefix}-block-${index}-schedule-notice`}
                      placeholder="행사 참가자 모두에게 공유할 내용을 입력해 주세요."
                      value={f.value}
                      onChange={(e) => f.onChange(e.target.value)}
                      maxLength={NOTICE_MAX_LENGTH}
                      showCharCount
                      className="min-h-[120px]"
                    />
                  )}
                />
              </div>
            </div>
          </div>
        )
      })}

      <div className="flex justify-center mt-6">
        <Button variant="secondary" onClick={onAddBlock} disabled={disabled}>
          <Plus className="h-5 w-5 mr-1" />
          장소 추가
        </Button>
      </div>
    </div>
  )
}
OptionScheduleItemFormBody.displayName = 'OptionScheduleItemFormBody'
