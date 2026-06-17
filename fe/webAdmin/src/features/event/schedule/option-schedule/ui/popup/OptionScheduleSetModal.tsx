import { zodResolver } from '@hookform/resolvers/zod'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Controller, useForm, useWatch } from 'react-hook-form'

import { useEventSelectionStore } from '@/entities/event/store'
import {
  EMPTY_SCHEDULE_TIME_RANGE,
  scheduleTimeRangeFromDatetime12,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { ScheduleTimeRangeField } from '@/features/event/schedule/_shared/form-fields/ScheduleTimeRangeField'
import { OptionScheduleTargetModal } from '@/features/event/schedule/option-schedule/OptionScheduleTargetModal'
import { useOptionScheduleTargetStageCandidates } from '@/features/event/schedule/option-schedule/useOptionScheduleTargetStageCandidates'
import type { OptionScheduleSetModalProps, ParticipantInfo } from '@/features/event/schedule/types'
import { DatePicker } from '@/shared/components/date-picker'
import { fieldErrorId, getFieldErrors, hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { formatDate } from '@/shared/lib/format'
import { cn } from '@/shared/lib/utils'
import { FieldError } from '@/shared/ui/field'
import { Input } from '@/shared/ui/input'
import { Popup } from '@/shared/ui/popup'
import { RadioGroup, RadioGroupItem } from '@/shared/ui/radio'
import { Textarea } from '@/shared/ui/textarea'
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'

import {
  type OptionScheduleSetFormValues,
  optionScheduleSetSchema,
} from '../../optionScheduleSetSchema'
import { useGetOptionScheduleSet } from '../../useGetOptionScheduleSet'
import { useOptionScheduleSetForm } from '../../useOptionScheduleSetForm'
import { useStagingBulkUpload } from '../../useStagingBulkUpload'

const getDefaultValues = (): OptionScheduleSetFormValues => ({
  setName: '',
  recipientType: '',
  deadline: null,
  notes: '',
  ...EMPTY_SCHEDULE_TIME_RANGE,
})

const FIELD_IDS = {
  setName: 'option-schedule-set-name',
  eventDate: 'option-schedule-set-event-date',
  deadline: 'option-schedule-set-deadline',
  notes: 'option-schedule-set-notes',
} as const

/** 중첩 Dialog 닫힘 후 부모 팝업에 aria-hidden 이 남아 Tab 포커스가 막히는 Radix 이슈 복구 */
const restoreOpenDialogAccessibility = () => {
  queueMicrotask(() => {
    document
      .querySelectorAll<HTMLElement>('[data-dialog-content][data-state="open"]')
      .forEach((el) => {
        el.removeAttribute('aria-hidden')
        el.removeAttribute('data-aria-hidden')
      })
  })
}

// ─── OptionScheduleSetModal ───────────────────────────────────────────────────

export const OptionScheduleSetModal = ({
  open,
  onOpenChange,
  selectedDate,
  optionScheduleNo,
}: OptionScheduleSetModalProps) => {
  const isEdit = optionScheduleNo != null
  const [openPersonnelManageModal, setOpenPersonnelManageModal] = useState(false)
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  // 신규 등록 — '일부 참가자' 팝업에서 고른 접수 대상자(세트 등록 요청에 동봉)
  const [stagedTargets, setStagedTargets] = useState<ParticipantInfo[]>([])
  const stageCandidates = useOptionScheduleTargetStageCandidates({
    eventCode: selectedEventCode,
    open: !isEdit && openPersonnelManageModal,
  })

  const stagingBulk = useStagingBulkUpload({
    selectedEventCode,
    candidates: stageCandidates.candidates,
  })
  const { mutateAsync: stagingBulkMutateAsync } = stagingBulk

  const handleStagingBulkConfirm = useCallback(
    async (file: File) => {
      try {
        const outcome = await stagingBulkMutateAsync(file)
        if (outcome.completed && outcome.matched) {
          setStagedTargets(outcome.matched)
          setOpenPersonnelManageModal(false)
        }
        return outcome
      } catch {
        return { completed: false }
      }
    },
    [stagingBulkMutateAsync, setStagedTargets, setOpenPersonnelManageModal],
  )

  const {
    data: optionSetDetail,
    isLoading: isDetailLoading,
    isError: isDetailError,
  } = useGetOptionScheduleSet(optionScheduleNo, open && isEdit)

  const isShared = optionSetDetail?.shareYn === 'Y'
  const isTargetLocked = isEdit && isShared
  const isEditable = !isEdit || !!optionSetDetail
  const formLocked = isEdit && (isDetailLoading || !optionSetDetail)

  const { reset, trigger, control, formState, setError, clearErrors } = useForm<OptionScheduleSetFormValues>({
    resolver: zodResolver(optionScheduleSetSchema),
    defaultValues: getDefaultValues(),
    mode: 'onTouched',
    reValidateMode: 'onChange',
  })
  const { errors, isValid } = formState

  const [
    setName,
    recipientType,
    deadline,
    notes,
    startHour,
    startMinute,
    endHour,
    endMinute,
  ] = useWatch({
    control,
    name: [
      'setName',
      'recipientType',
      'deadline',
      'notes',
      'startHour',
      'startMinute',
      'endHour',
      'endMinute',
    ],
  })

  const eventDateLabel = useMemo(() => {
    if (isEdit && optionSetDetail?.eventDate) {
      const d = formatDate.parseYYYYMMDD(optionSetDetail.eventDate)
      return d ? formatDate.dottedDate(d) : '-'
    }
    if (selectedDate?.id) {
      return formatDate.format(selectedDate.id, 'yyyy.MM.dd') || '-'
    }
    return '-'
  }, [isEdit, optionSetDetail, selectedDate])

  const eventDate = useMemo(() => {
    if (isEdit) return formatDate.parseYYYYMMDD(optionSetDetail?.eventDate)
    const ymd = formatDate.toYYYYMMDD(selectedDate?.id)
    return formatDate.parseYYYYMMDD(ymd)
  }, [isEdit, optionSetDetail?.eventDate, selectedDate?.id])

  const maxDeadlineDate = useMemo(() => {
    if (!eventDate) return undefined
    const prevDay = new Date(eventDate)
    prevDay.setDate(prevDay.getDate() - 1)
    return prevDay
  }, [eventDate])

  const minDeadlineDate = useMemo(() => {
    const today = new Date()
    today.setHours(0, 0, 0, 0)
    return today
  }, [])

  // insert 모드: 열릴 때 폼 초기화
  useEffect(() => {
    if (!open || isEdit) return
    clearErrors('root')
    reset(getDefaultValues())
    setStagedTargets([])
  }, [open, isEdit, reset, clearErrors])

  // edit 모드: 상세 조회 완료 시 폼 채우기 + 검증
  useEffect(() => {
    if (!open || !optionSetDetail) return
    clearErrors('root')
    reset({
      setName: optionSetDetail.optionScheduleName,
      recipientType: optionSetDetail.allTargetYn === 'Y' ? 'all' : 'partial',
      deadline: formatDate.parseYYYYMMDD(optionSetDetail.registrationDeadlineDate) ?? null,
      notes: optionSetDetail.guideMessage ?? '',
      ...scheduleTimeRangeFromDatetime12(
        optionSetDetail.startDatetime,
        optionSetDetail.endDatetime,
      ),
    })
    void trigger()
  }, [open, optionSetDetail, reset, trigger, clearErrors])

  const { handleSubmit, isPending } = useOptionScheduleSetForm({
    form: {
      setName: setName ?? '',
      recipientType: recipientType ?? '',
      deadline: deadline ?? undefined,
      schedules: [],
      notes: notes ?? '',
    },
    timeRange: {
      startHour: startHour ?? '',
      startMinute: startMinute ?? '',
      endHour: endHour ?? '',
      endMinute: endMinute ?? '',
    },
    optionScheduleNo,
    optionSetDetail,
    selectedDate,
    isEdit,
    isTargetLocked,
    targetUserCodeList:
      !isEdit && recipientType === 'partial'
        ? stagedTargets.map((p) => p.userCode)
        : undefined,
    onOpenChange,
  })

  // edit 모드 전용 — 참가자 미등록 아이템 목록 (취소 아이템 제외)
  const itemsMissingParticipants = useMemo(() => {
    if (!isEdit || !optionScheduleNo) return []
    const optionSet = selectedDate?.optionScheduleSets?.find(
      (s) => s.optionScheduleNo === optionScheduleNo
    )
    return (optionSet?.itemList ?? []).filter(
      (item) => item.cancelYn !== 'Y' && item.participantCount === 0
    )
  }, [isEdit, optionScheduleNo, selectedDate])

  const handleConfirm = async () => {
    clearErrors('root')
    if (itemsMissingParticipants.length > 0) {
      setError('root', {
        message: itemsMissingParticipants
          .map((item) => `${item.itemName}일정의 참가자를 등록해 주세요.`)
          .join('\n'),
      })
      return
    }
    if (!isEdit && recipientType === 'partial' && stagedTargets.length === 0) {
      setError('root', { message: '접수 대상자를 1명 이상 선택해 주세요.' })
      return
    }
    await handleSubmit()
  }

  const isSubmitDisabled = !isValid || isPending || !isEditable || formLocked

  const title = isEdit ? '옵션일정 세트 수정' : '옵션일정 세트 등록'
  const confirmLabel = isEdit ? '수정' : '등록'

  // 수정: 세트 PK 존재 시 Target API. 신규: 행사 선택돼 있으면 스테이징 팝업 오픈 가능.
  const canOpenTargetModal = isEdit ? optionScheduleNo != null : !!selectedEventCode

  /**
   * staging 모달이 닫히는 도중(애니메이션 포함)에는 부모 onOpenChange(false)를 억제해야 한다.
   * openPersonnelManageModal state는 React 재렌더 이후 갱신되므로, Radix의 onInteractOutside가
   * 발화하는 시점에 이미 false로 바뀐다. ref를 사용해 동기적으로 "닫히는 중" 상태를 유지한다.
   */
  const isTargetModalClosingRef = useRef(false)

  const handlePersonnelModalOpenChange = useCallback((next: boolean) => {
    if (!next) isTargetModalClosingRef.current = true
    setOpenPersonnelManageModal(next)
    if (!next) {
      restoreOpenDialogAccessibility()
      // Radix 닫힘 애니메이션(dialog.tsx `duration-200`=200ms) + 포커스 복귀 이벤트 종료 후 억제 해제
      setTimeout(() => {
        isTargetModalClosingRef.current = false
      }, 400)
    }
  }, [])

  const handleSetModalOpenChange = useCallback((next: boolean) => {
    if (!next && isTargetModalClosingRef.current) return
    onOpenChange(next)
  }, [onOpenChange])

  return (
    <>
      <Popup
        open={open}
        onOpenChange={handleSetModalOpenChange}
        title={title}
        size="md"
        cancelText="취소"
        confirmText={confirmLabel}
        onCancel={() => handleSetModalOpenChange(false)}
        onConfirm={handleConfirm}
        confirmDisabled={isSubmitDisabled}
      >
        <div className="pb-4">
          {isDetailError && (
            <p className="mb-4 text-center text-body-2 text-destructive">
              옵션일정 세트를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.
            </p>
          )}
          <div className="space-y-6">
            {/* 옵션일정 세트명 */}
            <div className="flex items-start gap-4">
              <label htmlFor={FIELD_IDS.setName} className="min-w-[120px] shrink-0 text-body-1">
                옵션일정 세트명
              </label>
              <div className="min-w-0 flex-1">
                <Controller
                  control={control}
                  name="setName"
                  render={({ field }) => (
                    <Input
                      id={FIELD_IDS.setName}
                      placeholder="옵션일정 세트명을 입력해 주세요. (최대 20자)"
                      value={field.value}
                      onChange={field.onChange}
                      onBlur={field.onBlur}
                      maxLength={20}
                      disabled={!isEditable || formLocked}
                      error={hasFieldError(errors.setName)}
                    />
                  )}
                />
                <FieldError id={fieldErrorId('setName')} className="mt-1 text-body-5" errors={getFieldErrors(errors.setName)} />
              </div>
            </div>

            {/* 날짜 */}
            <div className="flex items-center gap-4">
              <label htmlFor={FIELD_IDS.eventDate} className="min-w-[120px] text-body-1">
                날짜
              </label>
              <Input
                id={FIELD_IDS.eventDate}
                className="w-full"
                value={eventDateLabel}
                readOnly
                tabIndex={-1}
              />
            </div>

            {/* 접수 대상 */}
            <div className="flex items-start gap-4">
              <div className="flex min-w-[120px] items-center gap-1">
                <label id="option-set-recipient-type-label" className="text-body-1">접수 대상</label>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      className="inline-flex h-6 w-6 items-center justify-center"
                      aria-label="접수 대상 도움말"
                    >
                      <img src="/images/common/icon_tooltip_gray.svg" className="h-5 w-5" alt="" />
                    </button>
                  </TooltipTrigger>
                  <TooltipContent className="max-w-[360px]" side="bottom" align="start">
                    <ul className="list-disc pl-4 space-y-1">
                      <li>해당 옵션일정을 신청할 수 있는 접수 대상자를 선택해 주세요.</li>
                      <li>
                        전체 대상자 <br />
                        - 행사 참가 인원 전체 대상으로 옵션일정 신청을 받을 수 있습니다.
                      </li>
                      <li>
                        일부 참가자만 선택 가능 <br />- 행사 참가 인원 중 일부 대상만 신청 받을
                        경우 선택해 주세요. 등록 후 일정 관리 화면에서 [접수 대상자 등록]을 이어서
                        진행해 주세요.
                      </li>
                    </ul>
                  </TooltipContent>
                </Tooltip>
              </div>

              <div>
                <Controller
                  control={control}
                  name="recipientType"
                  render={({ field }) => (
                    <div>
                      <RadioGroup
                        aria-labelledby="option-set-recipient-type-label"
                        value={field.value}
                        onValueChange={(value) => {
                          if (isTargetLocked || formLocked) return
                          const recipientType = value as 'all' | 'partial'
                          field.onChange(recipientType)
                          void trigger('recipientType')
                          if (recipientType === 'all') {
                            setStagedTargets([])
                          } else if (recipientType === 'partial' && canOpenTargetModal) {
                            setOpenPersonnelManageModal(true)
                          }
                        }}
                        className="flex w-full gap-6"
                      >
                        <div className="flex items-center gap-3">
                          <RadioGroupItem
                            value="all"
                            id="recipient-all"
                            disabled={isTargetLocked || !isEditable || formLocked}
                          />
                          <label
                            htmlFor="recipient-all"
                            className={
                              isTargetLocked
                                ? 'cursor-not-allowed text-body-2 text-gray-2'
                                : 'cursor-pointer text-body-2'
                            }
                          >
                            전체 참가자
                          </label>
                        </div>
                        <div className="flex items-center gap-3">
                          <RadioGroupItem
                            value="partial"
                            id="recipient-partial"
                            disabled={isTargetLocked || !isEditable || formLocked}
                            onClick={() => {
                              // 이미 '일부' 선택 상태에서 다시 눌러도 접수 대상자 팝업 재오픈
                              if (
                                field.value === 'partial' &&
                                !isTargetLocked &&
                                !formLocked &&
                                canOpenTargetModal
                              ) {
                                setOpenPersonnelManageModal(true)
                              }
                            }}
                          />
                          <label
                            htmlFor="recipient-partial"
                            className={
                              isTargetLocked
                                ? 'cursor-not-allowed text-body-2 text-gray-2'
                                : 'cursor-pointer text-body-2'
                            }
                          >
                            일부 참가자
                          </label>
                        </div>
                      </RadioGroup>
                      {isTargetLocked ? (
                        <div className="mt-4 flex items-center gap-2 text-body-5 text-gray-2">
                          <div className="h-1 w-1 shrink-0 rounded-full bg-disabled-foreground2" />
                          <p>
                            접수 마감까지 옵션을 선택하지 않을 경우, 잔여 인원은 가장 많은
                            옵션으로 자동 배정돼요.
                          </p>
                        </div>
                      ) : null}
                    </div>
                  )}
                />
                <FieldError id={fieldErrorId('recipientType')} className="mt-1 text-body-5" errors={getFieldErrors(errors.recipientType)} />
              </div>
            </div>

            <ScheduleTimeRangeField
              control={control}
              disabled={!isEditable || formLocked}
              onAfterChange={() => {
                void trigger('startHour')
              }}
              startHourError={errors.startHour}
            />

            {/* 접수 마감일 */}
            <div className="flex items-start gap-4">
              <label htmlFor={FIELD_IDS.deadline} className="min-w-[120px] shrink-0 text-body-1">
                접수 마감일
              </label>
              <div
                className={cn(
                  'min-w-0 flex-1',
                  (!isEditable || formLocked) && 'pointer-events-none opacity-60',
                )}
              >
                <Controller
                  control={control}
                  name="deadline"
                  render={({ field }) => (
                    <DatePicker
                      id={FIELD_IDS.deadline}
                      value={field.value ?? undefined}
                      onChange={(date) => { field.onChange(date ?? null); void trigger('deadline') }}
                      minDate={minDeadlineDate}
                      maxDate={maxDeadlineDate}
                      applyOnSelect
                      className="w-full"
                    />
                  )}
                />
                <FieldError
                  id={fieldErrorId('deadline')}
                  className="mt-1 text-body-5"
                  errors={getFieldErrors(errors.deadline)}
                />
              </div>
            </div>

            {/* 안내사항 */}
            <div className="space-y-2">
              <label htmlFor={FIELD_IDS.notes} className="text-body-1">
                안내사항 (선택)
              </label>
              <Controller
                control={control}
                name="notes"
                render={({ field }) => (
                  <Textarea
                    id={FIELD_IDS.notes}
                    placeholder="참가자에게 안내할 주요 내용이 있는 경우 입력해 주세요. (최대 200자)"
                    value={field.value}
                    onChange={field.onChange}
                    onBlur={field.onBlur}
                    maxLength={200}
                    showCharCount
                    className="min-h-[180px]"
                    disabled={!isEditable || formLocked}
                  />
                )}
              />
            </div>

            {/* 참가자 미등록 에러 (edit 모드, 수정 시도 후 노출) */}
            {errors.root?.message && (
              <FieldError
                className="text-body-5"
                errors={errors.root.message
                  .split('\n')
                  .filter(Boolean)
                  .map((msg) => ({ message: msg }))}
              />
            )}
          </div>
        </div>
      </Popup>

      <OptionScheduleTargetModal
        open={openPersonnelManageModal}
        onOpenChange={handlePersonnelModalOpenChange}
        title="옵션일정 세트 접수 대상자"
        confirmText={isEdit ? '등록' : '적용'}
        optionScheduleNo={isEdit ? (optionSetDetail?.optionScheduleNo ?? optionScheduleNo) : undefined}
        eventCode={isEdit ? optionSetDetail?.eventCode : undefined}
        optionScheduleCode={isEdit ? optionSetDetail?.optionScheduleCode : undefined}
        staging={
          isEdit
            ? undefined
            : {
                candidates: stageCandidates.candidates,
                initialSelected: stagedTargets,
                isLoading: stageCandidates.isLoading,
                isBulkUploading: stagingBulk.isPending,
                onConfirm: setStagedTargets,
                onConfirmBulk: handleStagingBulkConfirm,
              }
        }
      />
    </>
  )
}
OptionScheduleSetModal.displayName = 'OptionScheduleSetModal'
