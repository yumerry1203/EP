import { insertInviteUser, type InsertInviteUserRequest } from '@repo/api/user-manage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { type InviteMemberFormData } from '@/features/company/group/inviteMemberSchema'
import { invalidateGroupQueries } from '@/features/company/group/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { formatPhone } from '@/shared/lib/format'
import { MSG } from '@/shared/messages/ko'

import type { InviteResult } from '../types'

interface InviteContext {
  orgnzNo: number
}

export const useGroupInviteMember = (
  context: InviteContext,
  onSuccess?: (result: InviteResult) => void
) => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const { mutateAsync, isPending } = useMutation({ mutationFn: insertInviteUser })

  const handleInvite = useCallback(
    async (values: InviteMemberFormData): Promise<boolean> => {
      const userRole = values.userRole
      if (!userRole) {
        await alert.error(MSG.group.roleRequired)
        return false
      }

      const orgnzNo = values.orgnzNo ? Number(values.orgnzNo) : context.orgnzNo

      try {
        const payload: InsertInviteUserRequest = {
          email: values.email,
          userName: values.userName,
          mobileNo: formatPhone.unformat(values.mobileNo),
          userRole,
          orgnzNo,
          // officePosition·officeDuty 는 스키마상 z.string().min(1) 필수값 — String() 캐스팅 불필요
          officePosition: values.officePosition,
          officeDuty: values.officeDuty,
        }

        const eventNo = values.eventNo
        if (typeof eventNo === 'number' && !Number.isNaN(eventNo)) {
          // server-docs insertInviteUser: eventNo 동반 시 eventRole 필수 (eventNickname 은 선택)
          payload.eventNo = eventNo
          // eventRole 은 스키마 superRefine 으로 행사 선택 시 필수 검증됨
          payload.eventRole = values.eventRole as 'O' | 'P'
          // 참가자명(별명)은 선택값 — 빈값이면 서버가 구성원명으로 폴백 처리. FE 폴백 미전송
          payload.eventNickname = values.eventNickname?.trim() ?? ''
        }

        await mutateAsync(payload)
        await invalidateGroupQueries(queryClient)
        await alert.success(MSG.group.invited)
        onSuccess?.({ success: true })
        return true
      } catch {
        return false
      }
    },
    [alert, mutateAsync, queryClient, context.orgnzNo, onSuccess]
  )

  return { handleInvite, isPending }
}
