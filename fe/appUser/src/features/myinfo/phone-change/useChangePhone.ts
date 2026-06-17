import {
  AUTH_TYPE_CHANGE_PHONE,
  insertAuthSmsAuth,
  updateAuthSmsAuthVerify,
} from '@repo/api/mobile-auth'
import { updateChangePhone } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { USER_CONTEXT_QUERY_KEY } from '@/entities/user/queryOptions'
import { MYINFO_DETAIL_QUERY_KEY } from '@/features/myinfo/queryKeys'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 휴대전화번호 변경 SMS 발송 뮤테이션
 * api: POST /app/v1/mobileAuth/insertAuthSmsAuth (authType=CP)
 * @returns authKey
 */
export const useSendSmsForChangePhone = () => {
  return useMutation({
    mutationFn: async (phoneNumber: string) => {
      const result = await insertAuthSmsAuth(phoneNumber, AUTH_TYPE_CHANGE_PHONE)
      return result.authKey
    },
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.phone.smsSent)
    },
  })
}

/**
 * 휴대전화번호 변경 SMS 검증 뮤테이션
 * api: POST /app/v1/mobileAuth/updateAuthSmsAuthVerify (authType=CP)
 */
export const useVerifySmsForChangePhone = () => {
  return useMutation({
    mutationFn: async (params: { authKey: string; authCode: string }) => {
      const result = await updateAuthSmsAuthVerify(
        params.authKey,
        params.authCode,
        AUTH_TYPE_CHANGE_PHONE
      )
      if (!result.verified) {
        throw new Error('인증번호가 올바르지 않습니다.')
      }
      return params.authKey
    },
  })
}

/**
 * 휴대전화번호 최종 변경 뮤테이션
 * api: POST /app/v1/mypage/updateChangePhone
 * 선행: insertAuthSmsAuth → updateAuthSmsAuthVerify → authKey 획득
 */
export const useChangePhone = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (authKey: string) => {
      await updateChangePhone(authKey)
    },
    onSuccess: () => {
      haptic.success()
      queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: MYINFO_DETAIL_QUERY_KEY })
    },
  })
}
