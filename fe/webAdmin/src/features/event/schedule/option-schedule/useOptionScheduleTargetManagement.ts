import {
  type EventOptionScheduleTargetCandidateDtoV1,
  getEventOptionScheduleSet,
  getEventOptionScheduleTargetCandidateList,
  getEventOptionScheduleTargetRegisteredList,
  updateEventOptionScheduleSet,
} from '@repo/api/event-option-schedule'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { buildSetTargetUpdatePayload } from '@/features/event/schedule/_shared/dual-panel/optionScheduleTargetModes'
import { scheduleKeys } from '@/features/event/schedule/queryKeys'
import type { ParticipantInfo } from '@/features/event/schedule/types'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

type Options = {
  optionScheduleNo: number | undefined
  open: boolean
  onSuccess: () => void
}

/** Target DTO → ParticipantInfo */
export const mapOptionScheduleTargetToParticipantInfo = (
  row: EventOptionScheduleTargetCandidateDtoV1
): ParticipantInfo => ({
  userClientNo: 0,
  userCode: row.userCode,
  nickname: row.participantName,
  orgnzName: row.orgnzName ?? '',
  officePosition: row.officePosition ?? undefined,
  officeDuty: row.officeDuty ?? undefined,
  disabled: row.disabledYn === 'Y',
})

const EMPTY: ParticipantInfo[] = []

export const useOptionScheduleTargetManagement = ({
  optionScheduleNo,
  open,
  onSuccess,
}: Options) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const enabled = open && optionScheduleNo != null

  const { data: allParticipants, isLoading: isCandidateLoading } = useQuery({
    queryKey: scheduleKeys.optionTargetCandidate(optionScheduleNo),
    queryFn: () =>
      getEventOptionScheduleTargetCandidateList({
        optionScheduleNo: optionScheduleNo!,
        pageNum: 0,
        pageSize: 0,
      }),
    enabled,
    select: (result) => result.list.map(mapOptionScheduleTargetToParticipantInfo),
  })

  const { data: initialScheduleParticipants, isLoading: isRegisteredLoading } = useQuery({
    queryKey: scheduleKeys.optionTargetRegistered(optionScheduleNo),
    queryFn: () =>
      getEventOptionScheduleTargetRegisteredList({
        optionScheduleNo: optionScheduleNo!,
        pageNum: 0,
        pageSize: 0,
      }),
    enabled,
    select: (result) => result.list.map(mapOptionScheduleTargetToParticipantInfo),
  })

  const saveMutation = useMutation({
    mutationFn: async (targetUserCodeList: string[]) => {
      if (optionScheduleNo == null)
        return Promise.reject(new Error('옵션일정 세트가 선택되지 않았습니다.'))
      // GET → UPDATE 사이 스테일 윈도우: 동시 편집 시 targetUserCodeList 외 필드가
      // 구버전으로 덮어씌워질 수 있다. 서버 PATCH /target 전용 엔드포인트 없으면 FE 단독 해결 불가.
      const setData = await getEventOptionScheduleSet(optionScheduleNo)
      return updateEventOptionScheduleSet(buildSetTargetUpdatePayload(setData, targetUserCodeList))
    },
  })

  const { mutateAsync: saveMutateAsync } = saveMutation

  const save = useCallback(
    async (targetUserCodeList: string[]) => {
      if (optionScheduleNo == null) return
      try {
        await saveMutateAsync(targetUserCodeList)
        await alert.success(MSG.schedule.option.targetUpdated)
        queryClient.invalidateQueries({
          queryKey: scheduleKeys.optionTargetRegistered(optionScheduleNo),
        })
        queryClient.invalidateQueries({
          queryKey: scheduleKeys.optionTargetCandidate(optionScheduleNo),
        })
        queryClient.invalidateQueries({ queryKey: scheduleKeys.all })
        onSuccess()
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [alert, onSuccess, optionScheduleNo, queryClient, saveMutateAsync]
  )

  return {
    allParticipants: allParticipants ?? EMPTY,
    initialScheduleParticipants: initialScheduleParticipants ?? EMPTY,
    isLoadingParticipants: isCandidateLoading || isRegisteredLoading,
    save,
    isSaving: saveMutation.isPending,
  }
}
