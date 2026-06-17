import {
  getInviteInfo,
  type InviteInfoResponse,
  updateAcceptInvite,
  updateAcceptInviteNoAuth,
  updateRejectInvite,
  updateRejectInviteNoAuth,
} from '@repo/api/invite'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { INVITE_INFO_QUERY_KEY_BASE, inviteInfoQueryKey } from '@/features/invitation/queryKeys'
import { haptic } from '@/shared/lib/haptic'

/**
 * 초대 정보 조회 — POST /app/v1/invite/getInviteInfo (비인증)
 *
 * 사용:
 * - 초대 라우트 `/invite/{clientNameEnglish}?email=` 진입 직후 분기
 *
 * registeredUser 기준:
 * - true → 기등록 회원: 이메일 인증 후 acceptInvite(TEMP) 로 로그인 처리
 * - false → 신규 가입: getInviteInfo 후 invite-email·insertSignup 등
 */
export const useGetInviteInfo = (
  clientNameEnglish: string | undefined,
  inviteEmail: string | undefined
) => {
  return useQuery<InviteInfoResponse | undefined>({
    queryKey: inviteInfoQueryKey(clientNameEnglish, inviteEmail),
    queryFn: async () => {
      if (!clientNameEnglish || !inviteEmail) return undefined
      return await getInviteInfo(clientNameEnglish, inviteEmail)
    },
    enabled: !!clientNameEnglish && !!inviteEmail,
    staleTime: 1000 * 60 * 5,
    retry: false,
  })
}

/**
 * 초대 수락/거절 mutation
 *
 * - registeredUser=true: acceptInvite/rejectInvite (TEMP 토큰 필요)
 * - registeredUser=false: acceptInviteNoAuth/rejectInviteNoAuth (비인증)
 *
 * accept 결과로 LoginResult 가 반환되면 호출자가 토큰 저장 + 라우팅 처리
 */
export const useInviteResponse = (userInviteNo: number | undefined) => {
  const queryClient = useQueryClient()

  const accept = useMutation({
    mutationFn: async (registered: boolean) => {
      if (!userInviteNo) throw new Error('userInviteNo required')
      if (registered) {
        return await updateAcceptInvite(userInviteNo)
      }
      return await updateAcceptInviteNoAuth(userInviteNo)
    },
    onSuccess: () => {
      haptic.success()
      void queryClient.invalidateQueries({ queryKey: INVITE_INFO_QUERY_KEY_BASE })
    },
  })

  const reject = useMutation({
    mutationFn: async (registered: boolean) => {
      if (!userInviteNo) throw new Error('userInviteNo required')
      if (registered) {
        await updateRejectInvite(userInviteNo)
        return
      }
      await updateRejectInviteNoAuth(userInviteNo)
    },
    onSuccess: () => {
      haptic.success()
      void queryClient.invalidateQueries({ queryKey: INVITE_INFO_QUERY_KEY_BASE })
    },
  })

  return { accept, reject }
}
