import { parseApiError } from '@repo/api'
import { type LoginClientItem } from '@repo/api/auth'
import { updateAcceptInvite, updateRejectInvite } from '@repo/api/invite'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback, useState } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { mapLoginResultToUserContext } from '@/entities/auth/types'
import { navigateAfterLoginByRole } from '@/features/auth/authSessionNavigation'
import { shouldRemoveStaleInviteFromPendingList } from '@/features/auth/inviteApiError'
import { refreshAuthContextFromServer } from '@/features/auth/refreshAuthContext'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { runLoginFollowUpOrRecover } from './applyAuthSession'
import { useSelectClient } from './useLogin'

/**
 * 회사 선택·초대 수락/거절 제출 플로우 (에러 표시 포함)
 *
 * - 비즈니스 로직은 features 훅에서, UI는 핸들러만 호출 (ARCHITECTURE §10)
 * - 초대 수락 성공 시: InviteAcceptLoginResponse(AT/RT + LoginCompleteStepData 평탄화) → setAuth → refreshAuthContextFromServer → 성공 alert → navigateAfterLoginByRole
 *   수락한 회사로 즉시 로그인 전환 (별도 selectClient 재호출 없음)
 * - 초대 거절 성공 시: pendingClientList 에서 해당 항목 제거 + 성공 alert (서버 재조회 불필요 — Step 2 응답이 최종 진실)
 * - alert 텍스트 포맷: `${clientName} ${orgnzName}의\n초대를 (수락|거절)하였습니다.` (공백 구분자, 줄바꿈 `\n`)
 */
export const useSelectClientHandlers = () => {
  const { alert } = useAlert()
  const navigate = useNavigate()

  const { handleSelectClient, isPending: isSelectPending } = useSelectClient()
  const [selectedClientNo, setSelectedClientNo] = useState<number | null>(null)

  const setAuth = useAuthStore((s) => s.setAuth)
  const setPendingClientList = useAuthStore((s) => s.setPendingClientList)

  const acceptMutation = useMutation({
    meta: { silent: true },
    mutationFn: (userInviteNo: number) => updateAcceptInvite(userInviteNo),
  })
  const rejectMutation = useMutation({
    meta: { silent: true },
    mutationFn: (userInviteNo: number) => updateRejectInvite(userInviteNo),
  })

  const removeInviteFromPendingList = useCallback(
    (userInviteNo: number) => {
      const current = useAuthStore.getState().pendingClientList ?? []
      const next = current.filter((c) => c.userInviteNo !== userInviteNo)
      setPendingClientList(next.length > 0 ? next : null)
    },
    [setPendingClientList]
  )

  const handleSelect = useCallback(
    async (clientNo: number) => {
      setSelectedClientNo(clientNo)
      try {
        await handleSelectClient({ clientNo })
        // 성공 시에만 정리 — 실패 시 tempToken·목록 유지(가드·SelectClientContent와 일치). 알림은 handleSelectClient
        setPendingClientList(null)
      } catch {
        // 에러는 useSelectClient.handleSelectClient에서 이미 표시됨
      } finally {
        setSelectedClientNo(null)
      }
    },
    [handleSelectClient, setPendingClientList]
  )

  const handleAcceptInvite = useCallback(
    async (item: LoginClientItem) => {
      if (item.userInviteNo == null) {
        await alert.error(MSG.auth.inviteInfoInvalid)
        return
      }
      try {
        // updateAcceptInvite 응답은 LoginCompleteStepData 필드 + AT/RT 평탄화 구조
        const result = await acceptMutation.mutateAsync(item.userInviteNo)
        if (!result.accessToken || !result.refreshToken) {
          await alert.error(MSG.auth.inviteAcceptResponseInvalid)
          return
        }
        const user = mapLoginResultToUserContext(result)
        const currentClient =
          result.clientNo != null && result.clientName
            ? { clientNo: result.clientNo, clientName: result.clientName }
            : null
        setAuth(user, result.accessToken, result.refreshToken, currentClient)
        await runLoginFollowUpOrRecover(alert.error, async () => {
          await refreshAuthContextFromServer()
          setPendingClientList(null)
          const clientName = result.clientName ?? item.clientName
          const orgnzName = result.orgnzName ?? item.orgnzName
          const nameLabel = orgnzName ? `${clientName} ${orgnzName}` : clientName
          await alert.success(MSG.auth.inviteAccepted(nameLabel))
          navigateAfterLoginByRole(user.userRole, navigate)
        })
      } catch (err: unknown) {
        const { code, message } = parseApiError(err)
        if (shouldRemoveStaleInviteFromPendingList(code) && item.userInviteNo != null) {
          removeInviteFromPendingList(item.userInviteNo)
        }
        if (message) await alert.error(message)
      }
    },
    [acceptMutation, alert, setAuth, setPendingClientList, navigate, removeInviteFromPendingList]
  )

  const handleDeclineInvite = useCallback(
    async (item: LoginClientItem) => {
      if (item.userInviteNo == null) {
        await alert.error(MSG.auth.inviteInfoInvalid)
        return
      }
      const confirmed = await alert.confirm({
        title: (
          <div>
            초대 거절 시, 재수락이 불가합니다.
            <br />
            거절하시겠습니까?
          </div>
        ),
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (confirmed !== true) return
      try {
        const result = await rejectMutation.mutateAsync(item.userInviteNo)
        removeInviteFromPendingList(item.userInviteNo)
        const clientName = result.clientName ?? item.clientName
        const orgnzName = result.orgnzName ?? item.orgnzName
        const nameLabel = orgnzName ? `${clientName} ${orgnzName}` : clientName
        await alert.success(MSG.auth.inviteDeclined(nameLabel))
      } catch (err: unknown) {
        const { code, message } = parseApiError(err)
        if (shouldRemoveStaleInviteFromPendingList(code) && item.userInviteNo != null) {
          removeInviteFromPendingList(item.userInviteNo)
        }
        if (message) await alert.error(message)
      }
    },
    [rejectMutation, alert, removeInviteFromPendingList]
  )

  return {
    handleSelect,
    handleAcceptInvite,
    handleDeclineInvite,
    isSelectPending,
    isAcceptPending: acceptMutation.isPending,
    isRejectPending: rejectMutation.isPending,
    selectedClientNo,
  }
}
