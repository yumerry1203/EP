import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'
import { insertSignup, type InviteSignupRequest } from '@repo/api/invite'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { mapServerUserRoleToUserRole } from '@/entities/auth/types'
import { SIGNUP_TERMS_QUERY_KEY } from '@/entities/terms/useGetSignupTermsList'
import { useAlert } from '@/shared/hooks/useAlert'
import { SIGNUP_COMPLETED_KEY } from '@/shared/lib/auth/storage'

import { resolveInviteGuestFlowError } from '../inviteApiError'
import { useSignupStore } from '../signupStore'

/**
 * 초대 회원가입 Hook (POST /invite/insertSignup)
 * - useSignup(서비스 신청)과 분리. 분기는 useSignupSubmit에서 결정.
 * - 결과 화면 variant 는 inviteInfo.inviteRole(A/U/P) 기준.
 */
export const useInviteSignup = () => {
  const navigate = useNavigate()
  const { alert } = useAlert()
  const resetSignupStore = useSignupStore((s) => s.reset)
  const inviteInfo = useSignupStore((s) => s.inviteInfo)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: InviteSignupRequest) => insertSignup(data),
  })

  const { mutateAsync } = mutation

  const signup = useCallback(
    async (data: InviteSignupRequest) => {
      try {
        await mutateAsync(data)

        if (typeof window !== 'undefined') {
          sessionStorage.setItem(SIGNUP_COMPLETED_KEY, 'true')
        }

        // inviteInfo는 useSignupSubmit에서 truthy 보증 후 호출됨 (inviteRole 항상 존재).
        // 미설정 케이스는 mapServerUserRoleToUserRole이 'U'로 폴백.
        const variant = mapServerUserRoleToUserRole(inviteInfo?.inviteRole)

        navigate({ to: '/auth/result/$variant', params: { variant }, replace: true })
        resetSignupStore()
      } catch (err: unknown) {
        const { code, message } = parseApiError(err)
        if (code === BIZ_ERROR_CODES.TERMS_VERSION_MISMATCH) {
          // 캐시 무효화(동작)는 유지, 문구는 서버 message 그대로(FE 폴백 없음)
          queryClient.invalidateQueries({ queryKey: SIGNUP_TERMS_QUERY_KEY })
          if (message) await alert.error(message)
          return
        }

        const action = resolveInviteGuestFlowError(err)
        if (action.kind === 'redirect-login') {
          await alert.error(action.message)
          navigate({ to: '/' })
          return
        }
        if (action.kind === 'alert') {
          await alert.error(action.message)
        }
        // kind: 'none' (서버 message 없음) → 사일런트 소멸 (meta: { silent: true }와 동일 목적)
      }
    },
    [mutateAsync, navigate, alert, resetSignupStore, inviteInfo, queryClient]
  )

  return { ...mutation, signup }
}
