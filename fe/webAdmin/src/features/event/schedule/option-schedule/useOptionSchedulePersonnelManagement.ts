import {
  getEventOptionScheduleSet,
  updateEventOptionScheduleSet,
} from '@repo/api/event-option-schedule'
import {
  downloadExcelEventOptionScheduleParticipantTemplate,
  getOptionScheduleTargetValidatedUserCodes,
  uploadExcelEventOptionScheduleTarget,
} from '@repo/api/schedule'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import type { OptionScheduleTargetBulkUploadOutcome } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetBulkUploadOutcome'
import { buildSetTargetUpdatePayload } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetModes'
import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { useExcelDownload } from '@/shared/hooks/useExcelDownload'
import { MSG } from '@/shared/messages/ko'

import { mapOptionScheduleTargetExcelUploadResult } from './mapOptionScheduleTargetExcelUploadResult'

type UseOptionSchedulePersonnelManagementOptions = {
  eventCode: string | undefined
  optionScheduleCode: string | undefined
  optionScheduleNo: number | undefined
  onSuccess: () => void
}

export const useOptionSchedulePersonnelManagement = ({
  eventCode,
  optionScheduleCode,
  optionScheduleNo,
  onSuccess,
}: UseOptionSchedulePersonnelManagementOptions) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const downloadTemplateMutation = useExcelDownload({
    mutationFn: () => downloadExcelEventOptionScheduleParticipantTemplate(),
    buildFilename: () => '옵션일정_접수대상자_일괄등록_양식.xlsx',
  })

  const uploadMutation = useMutation({
    meta: { silent: true },
    mutationFn: async (file: File) => {
      if (!eventCode) return Promise.reject(new Error('행사가 선택되지 않았습니다.'))
      if (optionScheduleNo == null)
        return Promise.reject(new Error('옵션일정 세트가 선택되지 않았습니다.'))

      const uploadResult = await uploadExcelEventOptionScheduleTarget(
        file,
        eventCode,
        optionScheduleCode
      )
      if (!uploadResult.success) {
        return { saved: false as const, uploadResult }
      }

      const validatedCodes = getOptionScheduleTargetValidatedUserCodes(uploadResult)

      // GET → UPDATE 사이 스테일 윈도우: 동시 편집 시 targetUserCodeList 외 필드가
      // 구버전으로 덮어씌워질 수 있다. 서버 PATCH /target 전용 엔드포인트 없으면 FE 단독 해결 불가.
      const setData = await getEventOptionScheduleSet(optionScheduleNo)
      await updateEventOptionScheduleSet(buildSetTargetUpdatePayload(setData, validatedCodes))
      return { saved: true as const, uploadResult }
    },
  })

  const { mutateAsync: uploadMutateAsync } = uploadMutation

  const uploadBulk = useCallback(
    async (file: File): Promise<OptionScheduleTargetBulkUploadOutcome> => {
      try {
        const outcome = await uploadMutateAsync(file)
        await queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
        if (!outcome.saved) {
          return {
            completed: false,
            failed: mapOptionScheduleTargetExcelUploadResult(outcome.uploadResult),
          }
        }
        await alert.success(MSG.schedule.option.targetBulkRegistered)
        onSuccess()
        return { completed: true }
      } catch {
        return { completed: false }
      }
    },
    [alert, onSuccess, queryClient, uploadMutateAsync]
  )

  const downloadTemplate = useCallback(() => {
    downloadTemplateMutation.mutate(undefined)
  }, [downloadTemplateMutation])

  return {
    uploadBulk,
    downloadTemplate,
    isUploadingExcel: uploadMutation.isPending,
    isDownloadingTemplate: downloadTemplateMutation.isPending,
  }
}
