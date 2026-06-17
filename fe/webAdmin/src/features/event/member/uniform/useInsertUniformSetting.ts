import {
  type EventUniformSettingCreateRequestV1,
  insertEventUniformSetting,
} from '@repo/api/event-participant'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateMemberQueriesForEvent } from '@/features/event/member/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

/** 단체복 설정 등록 */
export const useInsertUniformSetting = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (data: EventUniformSettingCreateRequestV1) => insertEventUniformSetting(data),
  })
  const { mutateAsync } = mutation

  const saveUniformSetting = useCallback(
    async (data: EventUniformSettingCreateRequestV1) => {
      try {
        const result = await mutateAsync(data)
        if (!result.completed && result.removedParticipantList.length > 0) {
          await alert.warning(
            MSG.member.uniformConflictWarning(result.removedParticipantList.length)
          )
        } else {
          await alert.success(MSG.member.uniformSettingRegistered)
        }
        await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
        return result
      } catch {
        return null
      }
    },
    [mutateAsync, alert, queryClient]
  )

  return { ...mutation, saveUniformSetting }
}
