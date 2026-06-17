import {
  type EventParticipantInviteRequestV1,
  insertEventParticipantInvite,
} from '@repo/api/event-participant'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { invalidateMemberQueriesForEvent } from '@/features/event/member/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'
export const useEventParticipantInvite = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const inviteMutation = useMutation({
    mutationFn: (data: EventParticipantInviteRequestV1) => insertEventParticipantInvite(data),
  })

  const inviteParticipant = async (data: EventParticipantInviteRequestV1) => {
    try {
      await inviteMutation.mutateAsync(data)
      await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
      await alert.success(MSG.member.participantInvited)
      return true
    } catch {
      return false
    }
  }

  return {
    inviteParticipant,
    isInviting: inviteMutation.isPending,
  }
}
