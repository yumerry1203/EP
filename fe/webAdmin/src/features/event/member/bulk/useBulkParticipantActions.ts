import {
  type EventParticipantBulkRoleRequestV1,
  type EventParticipantBulkStatusRequestV1,
  type EventParticipantBulkUniformRequestV1,
  type EventRole,
  type ParticipationStatusCode,
  updateBulkEventRole,
  updateBulkParticipantUniform,
  updateBulkParticipationStatus,
} from '@repo/api/event-participant'
import { useCodeList } from '@repo/common-code'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateMemberQueriesForEvent } from '@/features/event/member/queryKeys'
import { runWithAlert } from '@/features/event/member/runWithAlert'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { decideBulkChangeDecision } from './bulkChangeDecision'

/**
 * 참가상태 일괄 변경
 *
 * @param selectedEventCode - 현재 선택된 행사 코드. null/undefined이면 handleBulkStatusChange가 즉시 false 반환.
 */
export const useBulkParticipationStatus = (selectedEventCode?: string | null) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const { map: participationLabelMap } = useCodeList('PARTICIPATION_STATUS')

  const mutation = useMutation({
    mutationFn: (data: EventParticipantBulkStatusRequestV1) => updateBulkParticipationStatus(data),
  })
  const { mutateAsync } = mutation

  const bulkChangeStatus = useCallback(
    (data: EventParticipantBulkStatusRequestV1): Promise<boolean> =>
      runWithAlert(
        async () => {
          await mutateAsync(data)
          await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
        },
        alert,
        { successMsg: MSG.member.bulkStatusChanged }
      ),
    [mutateAsync, alert, queryClient]
  )

  const handleBulkStatusChange = useCallback(
    async (
      status: ParticipationStatusCode,
      selectedMembers: Array<{
        userClientNo: number
        participationStatusCode?: ParticipationStatusCode
      }>
    ): Promise<boolean> => {
      if (!selectedEventCode) return false
      const changedUserClientNos = selectedMembers
        .filter((member) => member.participationStatusCode !== status)
        .map((member) => member.userClientNo)
      const decision = decideBulkChangeDecision(selectedMembers.length, changedUserClientNos.length)

      if (decision === 'none') {
        await alert.warning(MSG.member.bulkStatusNoChange)
        return false
      }

      if (decision === 'direct') {
        return bulkChangeStatus({
          eventCode: selectedEventCode,
          userClientNoList: changedUserClientNos,
          participationStatus: status,
        })
      }

      const nextStatusLabel = participationLabelMap[status] ?? ''
      const ok = await alert.confirm({
        description: MSG.member.bulkStatusChangeConfirm(nextStatusLabel),
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return false

      return bulkChangeStatus({
        eventCode: selectedEventCode,
        userClientNoList: changedUserClientNos,
        participationStatus: status,
      })
    },
    [selectedEventCode, alert, bulkChangeStatus, participationLabelMap]
  )

  return { ...mutation, bulkChangeStatus, handleBulkStatusChange }
}

/**
 * 행사 권한 일괄 변경
 *
 * @param selectedEventCode - 현재 선택된 행사 코드. null/undefined이면 handleBulkRoleChange가 즉시 false 반환.
 */
export const useBulkEventRole = (selectedEventCode?: string | null) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const { map: eventRoleLabelMap } = useCodeList('EVENT_ROLE')

  const mutation = useMutation({
    mutationFn: (data: EventParticipantBulkRoleRequestV1) => updateBulkEventRole(data),
  })
  const { mutateAsync } = mutation

  const bulkChangeRole = useCallback(
    (data: EventParticipantBulkRoleRequestV1): Promise<boolean> =>
      runWithAlert(
        async () => {
          await mutateAsync(data)
          await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
        },
        alert,
        { successMsg: MSG.member.bulkRoleChanged }
      ),
    [mutateAsync, alert, queryClient]
  )

  const handleBulkRoleChange = useCallback(
    async (
      role: EventRole,
      selectedMembers: Array<{ userClientNo: number; eventRoleCode?: EventRole }>
    ): Promise<boolean> => {
      if (!selectedEventCode) return false
      const changedUserClientNos = selectedMembers
        .filter((member) => member.eventRoleCode !== role)
        .map((member) => member.userClientNo)
      const decision = decideBulkChangeDecision(selectedMembers.length, changedUserClientNos.length)

      if (decision === 'none') {
        await alert.warning(MSG.member.bulkRoleNoChange)
        return false
      }

      if (decision === 'direct') {
        return bulkChangeRole({
          eventCode: selectedEventCode,
          userClientNoList: changedUserClientNos,
          eventRole: role,
        })
      }

      const nextRoleLabel = eventRoleLabelMap[role] ?? ''
      const ok = await alert.confirm({
        description: MSG.member.bulkRoleChangeConfirm(nextRoleLabel),
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (!ok) return false

      return bulkChangeRole({
        eventCode: selectedEventCode,
        userClientNoList: changedUserClientNos,
        eventRole: role,
      })
    },
    [selectedEventCode, alert, bulkChangeRole, eventRoleLabelMap]
  )

  return { ...mutation, bulkChangeRole, handleBulkRoleChange }
}

/** 단체복 일괄 변경 */
export const useBulkParticipantUniform = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: (data: EventParticipantBulkUniformRequestV1) => updateBulkParticipantUniform(data),
  })
  const { mutateAsync } = mutation

  const bulkChangeUniform = useCallback(
    (data: EventParticipantBulkUniformRequestV1): Promise<boolean> =>
      runWithAlert(
        async () => {
          await mutateAsync(data)
          await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
        },
        alert,
        { successMsg: MSG.member.bulkUniformChanged }
      ),
    [mutateAsync, alert, queryClient]
  )

  return { ...mutation, bulkChangeUniform }
}
