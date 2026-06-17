import {
  type EventOptionScheduleParticipantCandidateDtoV1,
  getEventOptionScheduleParticipantCandidateList,
  getEventOptionScheduleParticipantRegisteredList,
  updateEventOptionScheduleParticipant,
} from '@repo/api/event-option-schedule'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import type { ParticipantInfo } from '@/features/event/schedule/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

type Options = {
  optionScheduleItemNo: number | undefined
  optionScheduleNo: number | undefined
  open: boolean
  onSuccess: () => void
}

const mapDto = (row: EventOptionScheduleParticipantCandidateDtoV1): ParticipantInfo => ({
  userClientNo: row.userClientNo,
  userCode: row.userCode,
  nickname: row.participantName,
  orgnzName: row.orgnzName ?? '',
  officePosition: row.officePosition ?? undefined,
  officeDuty: row.officeDuty ?? undefined,
  disabled: row.disabledYn === 'Y',
})

const EMPTY: ParticipantInfo[] = []

/**
 * 옵션일정 아이템 참가자 관리 훅.
 *
 * SET 레벨(접수 대상자)과 독립적인 ITEM 레벨 참가자 REST API 를 사용한다.
 * - 후보: `getEventOptionScheduleParticipantCandidateList` (optionScheduleItemNo)
 * - 등록: `getEventOptionScheduleParticipantRegisteredList` (optionScheduleItemNo)
 * - 저장: `updateEventOptionScheduleParticipant` (optionScheduleNo + optionScheduleItemNo + participantUserCodeList)
 */
export const useOptionScheduleItemParticipantManagement = ({
  optionScheduleItemNo,
  optionScheduleNo,
  open,
  onSuccess,
}: Options) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const enabled = open && optionScheduleItemNo != null

  const { data: allParticipants, isLoading: isCandidateLoading } = useQuery({
    queryKey: scheduleKeys.optionParticipantCandidate(optionScheduleItemNo),
    queryFn: () =>
      getEventOptionScheduleParticipantCandidateList({
        optionScheduleItemNo: optionScheduleItemNo!,
        pageNum: 0,
        pageSize: 0,
      }),
    enabled,
    select: (result) => result.list.map(mapDto),
  })

  const { data: initialScheduleParticipants, isLoading: isRegisteredLoading } = useQuery({
    queryKey: scheduleKeys.optionParticipantRegistered(optionScheduleItemNo),
    queryFn: () =>
      getEventOptionScheduleParticipantRegisteredList({
        optionScheduleItemNo: optionScheduleItemNo!,
        pageNum: 0,
        pageSize: 0,
      }),
    enabled,
    select: (result) => result.list.map(mapDto),
  })

  const saveMutation = useMutation({
    mutationFn: (participantUserCodeList: string[]) => {
      if (optionScheduleNo == null)
        return Promise.reject(new Error('옵션일정 세트가 선택되지 않았습니다.'))
      if (optionScheduleItemNo == null)
        return Promise.reject(new Error('옵션일정 아이템이 선택되지 않았습니다.'))
      return updateEventOptionScheduleParticipant({
        optionScheduleNo,
        optionScheduleItemNo,
        participantUserCodeList,
      })
    },
  })

  const { mutateAsync: saveMutateAsync } = saveMutation

  const save = useCallback(
    async (participantUserCodeList: string[]) => {
      if (optionScheduleItemNo == null || optionScheduleNo == null) return
      try {
        await saveMutateAsync(participantUserCodeList)
        await alert.success(MSG.schedule.option.itemParticipantRegistered)
        queryClient.invalidateQueries({
          queryKey: scheduleKeys.optionParticipantCandidate(optionScheduleItemNo),
        })
        queryClient.invalidateQueries({
          queryKey: scheduleKeys.optionParticipantRegistered(optionScheduleItemNo),
        })
        queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
        onSuccess()
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, onSuccess, optionScheduleItemNo, optionScheduleNo, queryClient, saveMutateAsync]
  )

  return {
    allParticipants: allParticipants ?? EMPTY,
    initialScheduleParticipants: initialScheduleParticipants ?? EMPTY,
    isLoadingParticipants: isCandidateLoading || isRegisteredLoading,
    save,
    isSaving: saveMutation.isPending,
  }
}
