/**
 * 모바일 인증 기능 훅 (발송/확인/타이머/상태)
 *
 * 인증에 관한 기능은 전부 여기서 처리. 폼·팝업 구분 없이 항상 사용.
 * - authType: mobileAuthApi (SU, FI, FP, CP, CW, MU — @repo/api/mobile-auth 상수)
 * - apiAdapter: 다른 API 주입 (예: 마이페이지 휴대폰 변경)
 *
 * FSD: shared/hooks 레이어 — features 간 공유되는 SMS 인프라 훅.
 * features/account · features/mypage · features/auth 모두 import 가능.
 */
import { getApiErrorMessage, parseApiError } from '@repo/api'
import {
  AUTH_TYPE_CHANGE_PHONE,
  AUTH_TYPE_SIGNUP,
  type AuthSmsAuthedType,
  type AuthSmsPublicType,
  insertAuthSmsAuth,
  insertSmsAuth,
  updateAuthSmsAuthVerify,
  updateSmsAuthVerify,
} from '@repo/api/mobile-auth'
import { useMutation } from '@tanstack/react-query'
import { useCallback, useState } from 'react'

import { useAlert } from '@/shared/hooks/useAlert'
import { useAuthTimer } from '@/shared/hooks/useAuthTimer'
import { getPhoneDigits, validatePhoneFormat } from '@/shared/lib/validation/primitives'
import { MSG } from '@/shared/messages/ko'
import type {
  MobileAuthApiAdapter,
  MobileAuthFlowReturn,
  MobileAuthStatus,
  UseMobileAuthFlowOptions,
} from '@/shared/types/mobileAuth'

// ----- API 뮤테이션 (authType 사용 시에만, apiAdapter 사용 시에는 미사용) -----
/** insertSmsAuth — 공개 SMS 발송 (authType 주입, verifyPublicMutation과 대칭) */
const useSendAuthCode = (authType: AuthSmsPublicType = AUTH_TYPE_SIGNUP) =>
  useMutation({
    meta: { silent: true },
    mutationFn: (phoneNumber: string) => insertSmsAuth({ phoneNumber, authType }),
  })
const useVerifyAuthCode = (authType: AuthSmsPublicType = AUTH_TYPE_SIGNUP) =>
  useMutation({
    meta: { silent: true },
    mutationFn: (data: { authKey: string; authCode: string }) =>
      updateSmsAuthVerify(data.authKey, data.authCode, authType),
  })
const useSendAuthCodeAuth = (authType: AuthSmsAuthedType) =>
  useMutation({
    meta: { silent: true },
    mutationFn: (phoneNumber: string) => insertAuthSmsAuth(phoneNumber, authType),
  })
const useVerifyAuthCodeAuth = (authType: AuthSmsAuthedType) =>
  useMutation({
    meta: { silent: true },
    mutationFn: (data: { authKey: string; authCode: string }) =>
      updateAuthSmsAuthVerify(data.authKey, data.authCode, authType),
  })

/**
 * options의 discriminated union을 분기해 4개 뮤테이션에 필요한 타입 확정 값을 반환.
 * 훅 본체 밖에서 실행되므로 Rules of Hooks 위반 없음.
 * TypeScript control flow narrowing으로 as 캐스트 없이 타입이 좁혀진다.
 */
const resolveAuthOptions = (options: UseMobileAuthFlowOptions) => {
  if ('apiAdapter' in options && options.apiAdapter != null) {
    return {
      adapter: options.apiAdapter,
      requiresAuth: false as const,
      publicAuthType: AUTH_TYPE_SIGNUP,
      authedAuthType: AUTH_TYPE_CHANGE_PHONE,
    }
  }
  if (options.requiresAuth === true) {
    // TypeScript가 UseMobileAuthFlowOptionsAuthed로 narrowing → options.authType: AuthSmsAuthedType
    return {
      adapter: undefined,
      requiresAuth: true as const,
      publicAuthType: AUTH_TYPE_SIGNUP,
      authedAuthType: options.authType,
    }
  }
  // TypeScript가 UseMobileAuthFlowOptionsPublic으로 narrowing → options.authType: AuthSmsPublicType
  return {
    adapter: undefined,
    requiresAuth: false as const,
    publicAuthType: options.authType,
    authedAuthType: AUTH_TYPE_CHANGE_PHONE,
  }
}

const SEND_SUCCESS_TITLE = MSG.mobileAuth.sendSuccessTitle

/** 발송 실행: adapter 또는 sendMutation 호출 후 onSuccess 호출. 에러 시 { success: false, errorMessage, errorCode } 반환 */
const executeSendAuthCode = async (params: {
  digits: string
  adapter: MobileAuthApiAdapter | undefined
  sendMutateAsync: (phone: string) => Promise<{ authKey: string; expireSeconds?: number }>
  onSuccess: (result: { authKey: string; expireSeconds?: number }) => void | Promise<void>
  sendSuccessMessage: string
  alert: {
    success: (title: string, message?: string) => Promise<void>
    error: (msg: string) => Promise<void>
  }
  setAdapterSending?: (v: boolean) => void
}): Promise<{ success: boolean; errorMessage?: string; errorCode?: number }> => {
  const {
    digits,
    adapter,
    sendMutateAsync,
    onSuccess,
    sendSuccessMessage,
    alert: alertApi,
    setAdapterSending,
  } = params
  if (adapter) {
    setAdapterSending?.(true)
    try {
      const result = await adapter.sendCode(digits)
      await onSuccess(result)
      await alertApi.success(SEND_SUCCESS_TITLE, sendSuccessMessage)
      return { success: true }
    } catch (error) {
      const msg = getApiErrorMessage(error)
      const { code } = parseApiError(error)
      if (msg) await alertApi.error(msg)
      return { success: false, errorMessage: msg, errorCode: Number(code) || undefined }
    } finally {
      setAdapterSending?.(false)
    }
  }
  try {
    const result = await sendMutateAsync(digits)
    await onSuccess(result)
    await alertApi.success(SEND_SUCCESS_TITLE, sendSuccessMessage)
    return { success: true }
  } catch (error) {
    const errorMessage = getApiErrorMessage(error)
    const { code } = parseApiError(error)
    if (errorMessage) await alertApi.error(errorMessage)
    return { success: false, errorMessage, errorCode: Number(code) || undefined }
  }
}

const VERIFY_FAIL_MESSAGE = MSG.mobileAuth.verifyFailed

/** 확인 실행: adapter 또는 verifyMutation 호출 후 검증 성공 시 onSuccess 호출 */
const executeVerifyAuthCode = async (params: {
  authKey: string
  authCode: string
  adapter: MobileAuthApiAdapter | undefined
  verifyMutateAsync: (params: {
    authKey: string
    authCode: string
  }) => Promise<{ verified: boolean }>
  onSuccess: () => void | Promise<void>
  verifySuccessMessage: string
  alert: { success: (msg: string) => Promise<void>; error: (msg: string) => Promise<void> }
  setAdapterVerifying?: (v: boolean) => void
}): Promise<{ success: boolean; errorMessage?: string }> => {
  const {
    authKey,
    authCode,
    adapter,
    verifyMutateAsync,
    onSuccess,
    verifySuccessMessage,
    alert: alertApi,
    setAdapterVerifying,
  } = params
  if (adapter) {
    setAdapterVerifying?.(true)
    try {
      const result = await adapter.verifyCode({ authKey, authCode })
      if (result.verified) {
        await onSuccess()
        await alertApi.success(verifySuccessMessage)
        return { success: true }
      }
      await alertApi.error(VERIFY_FAIL_MESSAGE)
      return { success: false, errorMessage: VERIFY_FAIL_MESSAGE }
    } catch (error) {
      const errorMessage = getApiErrorMessage(error)
      if (errorMessage) await alertApi.error(errorMessage)
      return { success: false, errorMessage }
    } finally {
      setAdapterVerifying?.(false)
    }
  }
  try {
    const result = await verifyMutateAsync({ authKey, authCode })
    if (result.verified) {
      await onSuccess()
      await alertApi.success(verifySuccessMessage)
      return { success: true }
    }
    await alertApi.error(VERIFY_FAIL_MESSAGE)
    return { success: false, errorMessage: VERIFY_FAIL_MESSAGE }
  } catch (error) {
    const errorMessage = getApiErrorMessage(error)
    if (errorMessage) await alertApi.error(errorMessage)
    return { success: false, errorMessage }
  }
}

/**
 * 모바일 인증 플로우 통합 훅
 *
 * @example
 * const flow = useMobileAuthFlow({ authType: AUTH_TYPE_SIGNUP })
 * const { success } = await flow.handleSendAuthCode(phoneNumber)
 */
export const useMobileAuthFlow = (options: UseMobileAuthFlowOptions): MobileAuthFlowReturn => {
  const {
    sendSuccessMessage = '인증번호가 발송되었습니다',
    verifySuccessMessage = '인증이 완료되었습니다.',
    skipPhoneValidation = false,
  } = options

  // discriminated union 분기 — as 캐스트 없이 타입이 확정됨
  const { adapter, requiresAuth, publicAuthType, authedAuthType } = resolveAuthOptions(options)

  const { alert } = useAlert()

  const [authCodeSent, setAuthCodeSent] = useState(false)
  const [mobileVerified, setMobileVerified] = useState(false)
  const [authKey, setAuthKey] = useState('')
  const [adapterSending, setAdapterSending] = useState(false)
  const [adapterVerifying, setAdapterVerifying] = useState(false)

  const { resendTimer, authCodeTimer, startResendTimer, startAuthCodeTimer, resetTimers } =
    useAuthTimer()

  /**
   * Rules of Hooks: 4개 뮤테이션을 항상 생성. 실제 사용 경로만 sendMutation/verifyMutation으로 선택.
   * publicAuthType·authedAuthType은 resolveAuthOptions에서 타입 보장된 값으로 전달됨.
   */
  const sendPublicMutation = useSendAuthCode(publicAuthType)
  const verifyPublicMutation = useVerifyAuthCode(publicAuthType)
  const sendAuthMutation = useSendAuthCodeAuth(authedAuthType)
  const verifyAuthMutation = useVerifyAuthCodeAuth(authedAuthType)

  const sendMutation = requiresAuth ? sendAuthMutation : sendPublicMutation
  const verifyMutation = requiresAuth ? verifyAuthMutation : verifyPublicMutation

  const sendMutateAsync = sendMutation.mutateAsync
  const verifyMutateAsync = verifyMutation.mutateAsync

  const handleSendAuthCode = useCallback(
    async (phoneNumber: string) => {
      const digits = getPhoneDigits(phoneNumber)
      if (!skipPhoneValidation) {
        const errorMessage = validatePhoneFormat(digits)
        if (errorMessage) return { success: false, errorMessage }
      }

      return executeSendAuthCode({
        digits,
        adapter,
        sendMutateAsync,
        onSuccess: (result) => {
          setMobileVerified(false)
          setAuthKey(result.authKey)
          setAuthCodeSent(true)
          startResendTimer(60)
          startAuthCodeTimer(result.expireSeconds ?? 300)
        },
        sendSuccessMessage,
        alert,
        setAdapterSending,
      })
    },
    [
      adapter,
      sendMutateAsync,
      startResendTimer,
      startAuthCodeTimer,
      sendSuccessMessage,
      alert,
      skipPhoneValidation,
    ]
  )

  const handleVerifyAuthCode = useCallback(
    async (authCode: string) => {
      if (!authCode) return { success: false, errorMessage: MSG.mobileAuth.codeInputRequired }
      if (!authKey) {
        await alert.error(MSG.mobileAuth.sendCodeFirst)
        return { success: false, errorMessage: MSG.mobileAuth.sendCodeFirst }
      }
      if (authCodeTimer <= 0) {
        await alert.error(MSG.mobileAuth.verifyTimeExpired)
        return { success: false, errorMessage: MSG.mobileAuth.verifyTimeExpired }
      }

      return executeVerifyAuthCode({
        authKey,
        authCode,
        adapter,
        verifyMutateAsync,
        onSuccess: () => {
          setMobileVerified(true)
          resetTimers()
        },
        verifySuccessMessage,
        alert,
        setAdapterVerifying,
      })
    },
    [adapter, authKey, authCodeTimer, verifyMutateAsync, resetTimers, alert, verifySuccessMessage]
  )

  const reset = useCallback(() => {
    setAuthCodeSent(false)
    setMobileVerified(false)
    setAuthKey('')
    resetTimers()
  }, [resetTimers])

  const isSending = adapter ? adapterSending : sendMutation.isPending
  const isVerifying = adapter ? adapterVerifying : verifyMutation.isPending

  const getStatus = (): MobileAuthStatus => {
    if (mobileVerified) return 'verified'
    if (isSending) return 'sending'
    if (isVerifying) return 'verifying'
    if (authCodeSent) return 'sent'
    return 'idle'
  }
  const status = getStatus()

  return {
    authCodeSent,
    mobileVerified,
    authKey,
    handleSendAuthCode,
    handleVerifyAuthCode,
    reset,
    resendTimer,
    authCodeTimer,
    canResend: resendTimer === 0,
    status,
    isSending,
    isVerifying,
  }
}
