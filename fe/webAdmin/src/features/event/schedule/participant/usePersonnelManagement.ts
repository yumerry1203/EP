import {
  downloadExcelEventScheduleParticipantTemplate,
  getEventScheduleParticipantCandidateList,
  getEventScheduleParticipantRegisteredList,
  updateEventScheduleParticipant,
  uploadExcelEventScheduleParticipant,
} from '@repo/api/schedule'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import type { ParticipantInfo } from '@/features/event/schedule/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { useExcelDownload } from '@/shared/hooks/useExcelDownload'
import { MSG } from '@/shared/messages/ko'
import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

import { mapScheduleParticipantExcelUploadResult } from './mapScheduleParticipantExcelUploadResult'

/** 일정 참가자 일괄등록 업로드 결과 — BulkUploadResultPopup(Figma 9076-146441) 연동 */
export interface ScheduleParticipantBulkUploadOutcome {
  /** true 면 등록 모달 닫기 (전체 성공) */
  completed: boolean
  /** 1건 이상 실패 시 결과 팝업용 */
  failed?: BulkUploadResultSummary
}

type UsePersonnelManagementOptions = {
  scheduleCode: string | undefined
  eventCode: string | undefined
  open: boolean
  onSuccess: () => void
}

const EMPTY_PARTICIPANTS: ParticipantInfo[] = []

export const usePersonnelManagement = ({
  scheduleCode,
  eventCode,
  open,
  onSuccess,
}: UsePersonnelManagementOptions) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const enabled = open && !!scheduleCode

  const { data: allParticipants, isLoading: isCandidateLoading } = useQuery({
    queryKey: scheduleKeys.participantCandidate(scheduleCode),
    queryFn: () => {
      if (!scheduleCode) return Promise.reject(new Error('일정이 선택되지 않았습니다.'))
      return getEventScheduleParticipantCandidateList({
        eventScheduleCode: scheduleCode,
        pageNum: 0,
        pageSize: 0,
      })
    },
    enabled,
    select: (result): ParticipantInfo[] => result.list,
  })

  const { data: initialScheduleParticipants, isLoading: isRegisteredLoading } = useQuery({
    queryKey: scheduleKeys.participantRegistered(scheduleCode),
    queryFn: () => {
      if (!scheduleCode) return Promise.reject(new Error('일정이 선택되지 않았습니다.'))
      return getEventScheduleParticipantRegisteredList({
        eventScheduleCode: scheduleCode,
        pageNum: 0,
        pageSize: 0,
      })
    },
    enabled,
    select: (result): ParticipantInfo[] => result.list,
  })

  const downloadTemplateMutation = useExcelDownload({
    mutationFn: () => {
      if (!eventCode || !scheduleCode)
        return Promise.reject(new Error('행사/일정이 선택되지 않았습니다.'))
      return downloadExcelEventScheduleParticipantTemplate({
        eventCode,
        eventScheduleCode: scheduleCode,
      })
    },
    buildFilename: () => '일정참가자_일괄등록_양식.xlsx',
  })

  const saveMutation = useMutation({
    mutationFn: (userClientNoList: number[]) => {
      if (!eventCode || !scheduleCode)
        return Promise.reject(new Error('행사/일정이 선택되지 않았습니다.'))
      return updateEventScheduleParticipant({
        eventCode,
        eventScheduleCodeList: [scheduleCode],
        participantScope: 'SELECTED',
        userClientNoList,
      })
    },
  })

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      if (!eventCode || !scheduleCode)
        return Promise.reject(new Error('행사/일정이 선택되지 않았습니다.'))
      return uploadExcelEventScheduleParticipant(file, eventCode, scheduleCode)
    },
  })

  const saveIndividual = useCallback(
    async (userClientNoList: number[]) => {
      if (!eventCode || !scheduleCode) return
      try {
        await saveMutation.mutateAsync(userClientNoList)
        await alert.success(MSG.schedule.participantRegistered)
        queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
        onSuccess()
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, eventCode, onSuccess, queryClient, saveMutation, scheduleCode]
  )

  const uploadBulk = useCallback(
    async (file: File): Promise<ScheduleParticipantBulkUploadOutcome> => {
      if (!eventCode || !scheduleCode) return { completed: false }
      try {
        const result = await uploadMutation.mutateAsync(file)
        await queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
        if (result.success) {
          await alert.success(MSG.schedule.participantBulkRegistered(result.successCount))
          onSuccess()
          return { completed: true }
        }
        return {
          completed: false,
          failed: mapScheduleParticipantExcelUploadResult(result),
        }
      } catch {
        return { completed: false }
      }
    },
    [alert, eventCode, onSuccess, queryClient, scheduleCode, uploadMutation]
  )

  const downloadTemplate = useCallback(() => {
    if (!eventCode || !scheduleCode) return
    downloadTemplateMutation.mutate(undefined)
  }, [eventCode, scheduleCode, downloadTemplateMutation])

  return {
    allParticipants: allParticipants ?? EMPTY_PARTICIPANTS,
    initialScheduleParticipants: initialScheduleParticipants ?? EMPTY_PARTICIPANTS,
    isLoadingParticipants: isCandidateLoading || isRegisteredLoading,
    saveIndividual,
    uploadBulk,
    downloadTemplate,
    isSaving: saveMutation.isPending,
    isUploadingExcel: uploadMutation.isPending,
    isDownloadingTemplate: downloadTemplateMutation.isPending,
  }
}
