import type {
  EventOptionScheduleSetCreateRequestV1,
  EventOptionScheduleSetGetResponseV1,
  EventOptionScheduleSetUpdateRequestV1,
} from '@repo/api/event-option-schedule'
import {
  insertEventOptionScheduleSet,
  updateEventOptionScheduleSet,
} from '@repo/api/event-option-schedule'
import { useMutation } from '@tanstack/react-query'

import { useEventSelectionStore } from '@/entities/event/store'
import {
  scheduleTimeRangeToApiDatetimes,
  type ScheduleTimeRangeValues,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'
import { useInvalidateSchedule } from '@/features/event/schedule/queryKeys'
import type { OptionScheduleSetForm, ScheduleDate } from '@/features/event/schedule/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { formatDate } from '@/shared/lib/format'
import { MSG } from '@/shared/messages/ko'

type UseOptionScheduleSetFormOptions = {
  form: OptionScheduleSetForm
  timeRange: ScheduleTimeRangeValues
  optionScheduleNo: number | undefined
  optionSetDetail: EventOptionScheduleSetGetResponseV1 | undefined
  selectedDate: ScheduleDate | undefined
  isEdit: boolean
  isTargetLocked: boolean
  /** 신규 등록 시 접수 대상자 userCode 목록 (일부 참가자). 전체·수정 시 undefined */
  targetUserCodeList?: string[]
  onOpenChange: (open: boolean) => void
}

export const useOptionScheduleSetForm = ({
  form,
  timeRange,
  optionScheduleNo,
  optionSetDetail,
  selectedDate,
  isEdit,
  isTargetLocked,
  targetUserCodeList,
  onOpenChange,
}: UseOptionScheduleSetFormOptions) => {
  const { alert } = useAlert()
  const selectedEventCode = useEventSelectionStore((s) => s.selectedEventCode)
  const invalidateSchedule = useInvalidateSchedule()

  const createSetMutation = useMutation({
    mutationFn: (data: EventOptionScheduleSetCreateRequestV1) => insertEventOptionScheduleSet(data),
  })
  const updateSetMutation = useMutation({
    mutationFn: (data: EventOptionScheduleSetUpdateRequestV1) => updateEventOptionScheduleSet(data),
  })

  const isPending = createSetMutation.isPending || updateSetMutation.isPending

  const doSubmit = async () => {
    const eventYmd = isEdit ? optionSetDetail?.eventDate : formatDate.toYYYYMMDD(selectedDate?.id)
    if (!eventYmd || !/^\d{8}$/.test(eventYmd)) {
      await alert.error(MSG.schedule.option.invalidEventDate)
      return
    }
    const optionScheduleName = form.setName.trim()
    const registrationDeadlineDate = formatDate.toYYYYMMDD(form.deadline)
    if (!registrationDeadlineDate || !/^\d{8}$/.test(registrationDeadlineDate)) return

    const { startDatetime, endDatetime } = scheduleTimeRangeToApiDatetimes(eventYmd, timeRange)
    if (!/^\d{12}$/.test(startDatetime) || !/^\d{12}$/.test(endDatetime)) return

    if (startDatetime >= endDatetime) return

    if (isEdit && optionScheduleNo != null) {
      if (!optionSetDetail) {
        await alert.error(MSG.schedule.option.setLoadFailed)
        return
      }
      const finalAllTargetYn: 'Y' | 'N' = isTargetLocked
        ? optionSetDetail.allTargetYn
        : form.recipientType === 'all'
          ? 'Y'
          : 'N'

      // SD-1 (데이터 손실 가드): allTargetYn='N' 수정 시 기존 등록 대상자를 반드시 동봉한다.
      // - 서버 계약: allTargetYn='N'이면 targetUserCodeList 필수(최소 1명), 'Y'면 서버가 무시.
      // - getEventOptionScheduleSet 응답의 targetUserCodeList가 SSOT이며, 이 시점에
      //   이미 optionSetDetail로 hydrate 완료되어 있으므로 추가 API 호출 없이 보존 가능.
      // - targetUserCodeList가 비었으면(등록 대상자 0명) allTargetYn='N' 저장 자체가 부적절.
      let targetUserCodeListForUpdate: string[] | undefined
      if (finalAllTargetYn === 'N') {
        const existing = optionSetDetail.targetUserCodeList ?? []
        if (existing.length === 0) {
          await alert.error(MSG.schedule.option.targetNotRegistered)
          return
        }
        targetUserCodeListForUpdate = existing
      }

      const body: EventOptionScheduleSetUpdateRequestV1 = {
        optionScheduleNo,
        eventDate: optionSetDetail.eventDate,
        optionScheduleName,
        registrationDeadlineDate,
        startDatetime,
        endDatetime,
        guideMessage: form.notes.trim() || undefined,
        allTargetYn: finalAllTargetYn,
        // allTargetYn='N'이면 기존 등록 대상자 목록 동봉(서버 계약 필수), 'Y'이면 서버가 무시하므로 미전송
        ...(targetUserCodeListForUpdate !== undefined
          ? { targetUserCodeList: targetUserCodeListForUpdate }
          : {}),
      }
      try {
        await updateSetMutation.mutateAsync(body)
        await invalidateSchedule()
        await alert.success(MSG.schedule.updated)
        onOpenChange(false)
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
      return
    }

    const eventCode = selectedEventCode?.trim()
    if (!eventCode) {
      await alert.error(MSG.schedule.option.noEventCode)
      return
    }

    try {
      await createSetMutation.mutateAsync({
        eventCode,
        eventDate: eventYmd,
        optionScheduleName,
        allTargetYn: form.recipientType === 'all' ? 'Y' : 'N',
        startDatetime,
        endDatetime,
        registrationDeadlineDate,
        guideMessage: form.notes.trim() || undefined,
        // 일부 참가자: 선택한 접수 대상자 동봉 (서버: allTargetYn='N'이면 필수). 전체면 미전송(서버가 무시)
        ...(form.recipientType === 'partial' && targetUserCodeList?.length
          ? { targetUserCodeList }
          : {}),
      })
      await invalidateSchedule()
      await alert.success(MSG.schedule.registered)
      onOpenChange(false)
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
    }
  }

  const handleSubmit = async () => {
    const ok = await alert.confirm({
      description: MSG.schedule.option.setSubmitConfirm(isEdit),
      confirmText: MSG.common.yes,
      cancelText: MSG.common.no,
    })
    if (!ok) return
    await doSubmit()
  }

  return { handleSubmit, isPending }
}
