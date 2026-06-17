import {
  getOptionScheduleTargetValidatedUserCodes,
  uploadExcelEventOptionScheduleTarget,
} from '@repo/api/schedule'
import { useMutation } from '@tanstack/react-query'

import type { StagingBulkUploadOutcome } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetBulkUploadOutcome'
import type { ParticipantInfo } from '@/features/event/schedule/types'

import { mapOptionScheduleTargetExcelUploadResult } from './mapOptionScheduleTargetExcelUploadResult'

type UseStagingBulkUploadOptions = {
  selectedEventCode: string | null | undefined
  candidates: ParticipantInfo[]
}

export const useStagingBulkUpload = ({
  selectedEventCode,
  candidates,
}: UseStagingBulkUploadOptions) => {
  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: async (file: File): Promise<StagingBulkUploadOutcome> => {
      if (!selectedEventCode)
        return Promise.reject(new Error('행사가 선택되지 않았습니다.'))

      const uploadResult = await uploadExcelEventOptionScheduleTarget(file, selectedEventCode)
      if (!uploadResult.success) {
        return {
          completed: false,
          failed: mapOptionScheduleTargetExcelUploadResult(uploadResult),
        }
      }

      const codes = getOptionScheduleTargetValidatedUserCodes(uploadResult)
      return {
        completed: true,
        matched: candidates.filter((c) => codes.includes(c.userCode)),
      }
    },
  })

  return {
    mutateAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
  }
}
