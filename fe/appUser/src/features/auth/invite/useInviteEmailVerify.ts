import { getInviteInfo } from '@repo/api/invite'
import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'

import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { haptic } from '@/shared/lib/haptic'
import { toHref } from '@/shared/lib/router'
import { useToastStore } from '@/shared/stores/toastStore'

import { useSignupStore } from '../signupStore'
import type { InviteEmailFormData } from '../types'

/**
 * 초대 이메일 인증 뮤테이션
 * - 폼에서 입력한 clientNameEnglish + email 로 POST /app/v1/invite/getInviteInfo 호출
 * - 성공 시 signupStore 세팅 (inviteToken 포함) + sign-up 라우트 이동
 */
export const useInviteEmailVerify = () => {
  return useMutation({
    mutationFn: (data: InviteEmailFormData) => getInviteInfo(data.clientNameEnglish, data.email),
    onSuccess: (response, data) => {
      useSignupStore.getState().setInviteData({
        email: data.email,
        userName: response.inviteName,
        userInviteNo: response.userInviteNo,
        clientNameEnglish: data.clientNameEnglish,
      })
      useSignupStore.getState().setInviteToken(response.inviteToken)
      haptic.success()
      router.push(toHref('/(auth)/sign-up'))
    },
    meta: { silent: true },
    onError: (error) => {
      const { code, message } = parseApiError(error, '')
      // 이미 가입된 회원(INVITE_ALREADY_REGISTERED)은 회원가입 대상이 아니라 로그인 대상이므로
      // 에러(haptic.error)로 막지 않고, 안내(haptic.warning) 토스트와 함께 로그인 화면으로 바로 이동시킨다.
      if (code === BIZ_ERROR_CODES.INVITE_ALREADY_REGISTERED) {
        haptic.warning()
        if (message) useToastStore.getState().info(message)
        router.replace(toHref('/(auth)/login'))
        return
      }
      haptic.error()
      if (message) useToastStore.getState().error(message)
    },
  })
}
