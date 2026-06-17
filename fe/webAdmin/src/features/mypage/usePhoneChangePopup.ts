/**
 * 휴대폰 변경 팝업: 공통 플로우·UI (useMobileAuthFlow + MobileAuthField)
 * api: mobileAuth/insertAuthSmsAuth → updateAuthSmsAuthVerify → mypage/updateChangePhone(authKey)
 *
 * COMPONENT-GUIDE Rule 1-6: 비즈니스 로직(API 호출·에러 처리)은 model 훅에서 담당.
 * UI는 훅만 사용, onSuccess로 성공 시 UI 동기화만 전달.
 */
import {
  AUTH_TYPE_CHANGE_PHONE,
  insertAuthSmsAuth,
  updateAuthSmsAuthVerify,
} from '@repo/api/mobile-auth'
import { updateChangePhone } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback, useMemo, useState } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'
import { useMobileAuthFieldProps } from '@/entities/auth/useMobileAuthFieldProps'
import { useAlert } from '@/shared/hooks/useAlert'
import { useMobileAuthFlow } from '@/shared/hooks/useMobileAuthFlow'
import { getPhoneDigits } from '@/shared/lib/validation/primitives'
import { MSG } from '@/shared/messages/ko'
import type { MobileAuthApiAdapter } from '@/shared/types/mobileAuth'

import { MY_INFO_QUERY_KEY } from './queryKeys'

/** 마이페이지 휴대폰 변경용 API 어댑터 (useMobileAuthFlow에 주입) */
const mypagePhoneAuthAdapter: MobileAuthApiAdapter = {
  async sendCode(phoneNumber: string) {
    const res = await insertAuthSmsAuth(phoneNumber, AUTH_TYPE_CHANGE_PHONE)
    return { authKey: res.authKey, expireSeconds: res.expireSeconds }
  },
  async verifyCode(params: { authKey: string; authCode: string }) {
    await updateAuthSmsAuthVerify(params.authKey, params.authCode, AUTH_TYPE_CHANGE_PHONE)
    return { verified: true }
  },
}

export interface UsePhoneChangePopupOptions {
  /** 팝업 닫은 뒤 UI 동기화 (스토어·폼 반영, me 쿼리 무효화 등) */
  onSuccess?: (phone: string) => void
}

export const usePhoneChangePopup = (options: UsePhoneChangePopupOptions) => {
  const { onSuccess } = options
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [confirmPending, setConfirmPending] = useState(false)

  const changePhoneMutation = useMutation({
    mutationFn: (authKey: string) => updateChangePhone(authKey),
  })
  const { mutateAsync: mutateChangePhone } = changePhoneMutation

  const flow = useMobileAuthFlow({
    apiAdapter: mypagePhoneAuthAdapter,
    sendSuccessMessage: MSG.mobileAuth.codeSent,
    verifySuccessMessage: MSG.mobileAuth.verified,
  })
  const authProps = useMobileAuthFieldProps(flow, {
    phoneLabel: '변경 휴대전화번호',
    phoneId: 'phone-change-number',
    codeId: 'phone-change-code',
  })
  const resetAuth = useMemo(() => authProps.reset ?? (() => {}), [authProps.reset])

  const openPopup = useCallback(() => {
    flow.reset()
    resetAuth()
    setOpen(true)
  }, [flow, resetAuth])

  const onConfirm = useCallback(async () => {
    if (!flow.mobileVerified || !flow.authKey) {
      await alert.error(MSG.phone.verifyRequired)
      return
    }
    const phoneNumber = getPhoneDigits(authProps.phone.value)
    setConfirmPending(true)
    try {
      await mutateChangePhone(flow.authKey)
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY }),
        queryClient.invalidateQueries({ queryKey: MY_INFO_QUERY_KEY }),
      ])
      onSuccess?.(phoneNumber)
      await alert.success(MSG.phone.changed)
      setOpen(false)
    } catch {
      // 에러 alert: MutationCache.onError 전역 핸들러
    } finally {
      setConfirmPending(false)
    }
  }, [
    flow.mobileVerified,
    flow.authKey,
    authProps.phone.value,
    mutateChangePhone,
    queryClient,
    onSuccess,
    alert,
  ])

  return {
    popupProps: {
      open,
      onOpenChange: setOpen,
      auth: authProps,
      onConfirm,
      confirmPending,
    },
    openPopup,
  }
}
