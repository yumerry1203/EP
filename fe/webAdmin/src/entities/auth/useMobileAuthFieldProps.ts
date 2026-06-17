/**
 * useMobileAuthFlow → MobileAuthField에 넘길 auth 객체
 *
 * 옵션만 두 가지: 검증(폼) 필드와 연결할지, 로컬 필드로 쓸지.
 * - form + phoneField + codeField: react-hook-form/zod 폼 필드와 연결
 * - standalone(form 없음): 로컬 state (팝업 등)
 *
 * 훅 규칙: 모든 훅을 최상단에서 동일 순서로 호출하고, 반환만 form/standalone 분기.
 */
import { BIZ_ERROR_CODES } from '@repo/api'
import { useCallback, useEffect, useState } from 'react'
import type { FieldPath, UseFormReturn } from 'react-hook-form'

import type { FieldErrorLike } from '@/shared/lib/fieldErrorUtils'
import { hasFieldError } from '@/shared/lib/fieldErrorUtils'
import { getPhoneDigits, validatePhoneFormat } from '@/shared/lib/validation/primitives'
import type { MobileAuthFlowReturn } from '@/shared/types/mobileAuth'
import type {
  MobileAuthBinding,
  MobileAuthCodeBinding,
  MobileAuthPhoneBinding,
} from '@/shared/types/mobileAuth'

/** 폼 연동 시 옵션 (phoneField/codeField로 폼 필드와 연결) */
export interface UseMobileAuthFieldPropsFormOptions<T extends Record<string, unknown>> {
  form: UseFormReturn<T>
  phoneField: FieldPath<T>
  codeField: FieldPath<T>
  /** 발송 에러 코드 31404(이메일로 계정 조회 실패) 시 에러를 라우팅할 이메일 필드 */
  emailField?: FieldPath<T>
  phoneLabel?: string
  phonePlaceholder?: string
  codePlaceholder?: string
  phoneId?: string
  codeId?: string
}

/** 팝업 등 폼 없이 사용 시 옵션 (로컬 state) */
export interface UseMobileAuthFieldPropsStandaloneOptions {
  phoneLabel?: string
  phonePlaceholder?: string
  codePlaceholder?: string
  phoneId?: string
  codeId?: string
  /** 전화번호 입력 비활성화 (MU 마스킹 해제 등 — 로그인 사용자 번호 고정) */
  phoneDisabled?: boolean
  /** 초기 전화번호 (reset 시 이 값으로 복원) */
  initialPhone?: string
}

export type UseMobileAuthFieldPropsOptions<T extends Record<string, unknown>> =
  | UseMobileAuthFieldPropsFormOptions<T>
  | (UseMobileAuthFieldPropsStandaloneOptions & { form?: never })

/** 반환: MobileAuthField의 auth prop. standalone일 때만 reset() 포함 (팝업 열 때 flow.reset + reset) */
export type UseMobileAuthFieldPropsReturn = MobileAuthBinding & { reset?: () => void }

/** useMobileAuthFieldProps 오버로드 타입 (화살표 함수 선언용) */
type UseMobileAuthFieldPropsOverload = {
  <T extends Record<string, unknown>>(
    flow: MobileAuthFlowReturn,
    options: UseMobileAuthFieldPropsFormOptions<T>
  ): MobileAuthBinding
  (
    flow: MobileAuthFlowReturn,
    options: UseMobileAuthFieldPropsStandaloneOptions
  ): MobileAuthBinding & { reset: () => void }
  <T extends Record<string, unknown>>(
    flow: MobileAuthFlowReturn,
    options: UseMobileAuthFieldPropsOptions<T>
  ): UseMobileAuthFieldPropsReturn
}

/**
 * useMobileAuthFlow + (폼 | 로컬 state) → MobileAuthField에 넘길 auth 객체
 * - form 있음: 폼 필드와 연동 (SignUpForm, FindIdForm, FindPwForm)
 * - form 없음: standalone, 로컬 state 사용 (휴대폰 변경 팝업). reset() 제공
 *
 * 훅 규칙 준수: useState/useCallback을 항상 동일 순서로 호출하고, 반환값만 form/standalone으로 분기.
 */
const useMobileAuthFieldPropsImpl = <T extends Record<string, unknown>>(
  flow: MobileAuthFlowReturn,
  options: UseMobileAuthFieldPropsOptions<T>
): UseMobileAuthFieldPropsReturn => {
  const hasForm = 'form' in options && options.form != null
  const optsForm = hasForm ? (options as UseMobileAuthFieldPropsFormOptions<T>) : null
  const form = optsForm?.form
  const phoneField = optsForm?.phoneField
  const codeField = optsForm?.codeField
  const emailField = optsForm?.emailField

  // Standalone 옵션 (form 모드에서도 안전하게 읽기)
  const standaloneOpts = !hasForm ? (options as UseMobileAuthFieldPropsStandaloneOptions) : null
  const initialPhone = standaloneOpts?.initialPhone ?? ''
  const phoneDisabled = standaloneOpts?.phoneDisabled ?? false

  // --- 훅: 항상 동일 순서로 호출 (rules-of-hooks) ---

  // Standalone 전용 state (form 모드에서는 미사용, 반환 시 사용하지 않음)
  const [phoneValue, setPhoneValue] = useState(initialPhone)
  const [codeValue, setCodeValue] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const [verifyError, setVerifyError] = useState<string | null>(null)

  // initialPhone이 나중에 확정되는 경우(auth hydration 등) 동기화
  useEffect(() => {
    if (initialPhone) setPhoneValue(initialPhone)
  }, [initialPhone])

  // Form 전용: form/phoneField/codeField 있을 때만 동작, 없으면 no-op (로직 누수 방지)
  const onSendCodeForm = useCallback(async () => {
    if (!form || phoneField === undefined || codeField === undefined) return
    const phone = (form.getValues(phoneField) ?? '') as string
    const digits = getPhoneDigits(phone)
    const err = validatePhoneFormat(digits)
    if (err) {
      form.setError(phoneField, { type: 'manual', message: err })
      return
    }
    const result = await flow.handleSendAuthCode(phone)
    if (!result.success && result.errorMessage) {
      // 31404: 이메일로 계정을 찾지 못한 경우 → emailField에 에러 표시
      if (result.errorCode === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND_BY_EMAIL && emailField !== undefined) {
        form.setError(emailField, { type: 'manual', message: result.errorMessage })
      } else {
        form.setError(phoneField, { type: 'manual', message: result.errorMessage })
      }
    } else {
      form.clearErrors(phoneField)
    }
  }, [flow, form, phoneField, codeField, emailField])

  const onVerifyForm = useCallback(async () => {
    if (!form || codeField === undefined) return
    const code = (form.getValues(codeField) ?? '') as string
    const result = await flow.handleVerifyAuthCode(code)
    if (!result.success && result.errorMessage) {
      form.setError(codeField, { type: 'manual', message: result.errorMessage ?? '' })
    } else {
      form.clearErrors(codeField)
    }
  }, [flow, form, codeField])

  // Standalone 전용
  const reset = useCallback(() => {
    setPhoneValue(initialPhone)
    setCodeValue('')
    setSendError(null)
    setVerifyError(null)
  }, [initialPhone])

  const onSendCodeStandalone = useCallback(async () => {
    setSendError(null)
    const result = await flow.handleSendAuthCode(phoneValue)
    if (!result.success && result.errorMessage) setSendError(result.errorMessage)
  }, [flow, phoneValue])

  const onVerifyStandalone = useCallback(async () => {
    setVerifyError(null)
    const result = await flow.handleVerifyAuthCode(codeValue)
    if (!result.success && result.errorMessage) setVerifyError(result.errorMessage)
  }, [flow, codeValue])

  // --- 반환만 분기 (훅 호출 없음) ---

  if (optsForm && form && phoneField !== undefined && codeField !== undefined) {
    const {
      phoneLabel,
      phonePlaceholder,
      codePlaceholder,
      phoneId,
      codeId,
    } = optsForm

    const errors = form.formState.errors
    const watched = form.watch([phoneField as FieldPath<T>, codeField as FieldPath<T>])
    const formPhoneValue = (watched?.[0] ?? '') as string
    const formCodeValue = (watched?.[1] ?? '') as string

    const phoneBinding: MobileAuthPhoneBinding = {
      value: formPhoneValue,
      onChange: (v: string) =>
        form.setValue(phoneField, v as Parameters<UseFormReturn<T>['setValue']>[1]),
      error: hasFieldError(errors[phoneField] as FieldErrorLike),
      disabled: flow.mobileVerified,
      label: phoneLabel,
      placeholder: phonePlaceholder,
      id: phoneId ?? String(phoneField),
    }

    const authCodeBinding: MobileAuthCodeBinding = {
      value: formCodeValue,
      onChange: (v: string) =>
        form.setValue(codeField, v as Parameters<UseFormReturn<T>['setValue']>[1]),
      error: hasFieldError(errors[codeField] as FieldErrorLike),
      placeholder: codePlaceholder,
      id: codeId ?? String(codeField),
    }

    const binding: MobileAuthBinding = {
      status: flow.status,
      resendTimer: flow.resendTimer,
      authCodeTimer: flow.authCodeTimer,
      authCodeSent: flow.authCodeSent,
      mobileVerified: flow.mobileVerified,
      isSending: flow.isSending,
      isVerifying: flow.isVerifying,
      onSendCode: onSendCodeForm,
      onVerify: onVerifyForm,
      phone: phoneBinding,
      authCode: authCodeBinding,
      sendError: null,
      verifyError: null,
    }
    return binding
  }

  // Standalone (팝업 등)
  const opts = options as UseMobileAuthFieldPropsStandaloneOptions
  const {
    phoneLabel,
    phonePlaceholder,
    codePlaceholder,
    phoneId = 'mobile-auth-phone-standalone',
    codeId = 'mobile-auth-code-standalone',
  } = opts

  const binding: MobileAuthBinding = {
    ...flow,
    onSendCode: onSendCodeStandalone,
    onVerify: onVerifyStandalone,
    phone: {
      value: phoneValue,
      onChange: setPhoneValue,
      error: !!sendError,
      disabled: phoneDisabled || flow.mobileVerified,
      label: phoneLabel,
      placeholder: phonePlaceholder,
      id: phoneId,
    },
    authCode: {
      value: codeValue,
      onChange: setCodeValue,
      error: !!verifyError,
      placeholder: codePlaceholder,
      id: codeId,
    },
    sendError,
    verifyError,
  }
  return { ...binding, reset }
}

export const useMobileAuthFieldProps = useMobileAuthFieldPropsImpl as UseMobileAuthFieldPropsOverload
