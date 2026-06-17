/**
 * 모바일 인증 공통 타입 (shared — features/auth·entities/auth·shared/hooks 에서 공유)
 *
 * useMobileAuthFlow, useMobileAuthFieldProps, MobileAuthField 등이 공통으로 사용.
 * FSD 규약상 shared 레이어에 위치하여 상위 레이어가 자유롭게 import 가능.
 */
import type { AuthSmsAuthedType, AuthSmsPublicType, AuthType } from '@repo/api/mobile-auth'
export type { AuthSmsAuthedType, AuthSmsPublicType, AuthType }

/**
 * 모바일 인증 단계 (버튼 문구·disabled 파생용)
 * - idle: 초기. 발송 전. [인증번호 전송] / 인증번호 입력 영역 숨김
 * - sending: 인증번호 발송 API 호출 중. [전송 중...] / 발송 버튼 비활성화
 * - sent: 발송 완료. 인증번호 입력 영역 표시. [재전송] / [인증번호 확인]
 * - verifying: 인증번호 확인 API 호출 중. [확인 중...] / 확인 버튼 로딩
 * - verified: 인증 완료. [재전송] / [인증완료](비활성). 재전송 시 sent로 리셋
 */
export type MobileAuthStatus = 'idle' | 'sending' | 'sent' | 'verifying' | 'verified'

/** API 어댑터: 발송/검증만 주입하면 플로우·UI 공통 */
export interface MobileAuthApiAdapter {
  sendCode: (phoneNumber: string) => Promise<{ authKey: string; expireSeconds?: number }>
  verifyCode: (params: { authKey: string; authCode: string }) => Promise<{ verified: boolean }>
}

interface UseMobileAuthFlowOptionsBase {
  sendSuccessMessage?: string
  verifySuccessMessage?: string
  /**
   * true 이면 handleSendAuthCode 내 클라이언트 전화번호 형식 검증(validatePhoneFormat)을 건너뜀.
   * MU(마스킹 해제) 등 전화번호가 마스킹되어 있고 서버가 세션 기반으로 SMS를 발송하는 경우에만 사용.
   */
  skipPhoneValidation?: boolean
}

/** 공개 SMS 경로 (SU·FI·FP — 로그인 불필요) */
export interface UseMobileAuthFlowOptionsPublic extends UseMobileAuthFlowOptionsBase {
  authType: AuthSmsPublicType
  requiresAuth?: false
  apiAdapter?: never
}

/** 인증 후 SMS 경로 (CP·CW·MU — 로그인 필요) */
export interface UseMobileAuthFlowOptionsAuthed extends UseMobileAuthFlowOptionsBase {
  authType: AuthSmsAuthedType
  requiresAuth: true
  apiAdapter?: never
}


interface UseMobileAuthFlowOptionsWithAdapter extends UseMobileAuthFlowOptionsBase {
  apiAdapter: MobileAuthApiAdapter
  authType?: never
  requiresAuth?: never
}

export type UseMobileAuthFlowOptions =
  | UseMobileAuthFlowOptionsPublic
  | UseMobileAuthFlowOptionsAuthed
  | UseMobileAuthFlowOptionsWithAdapter

interface MobileAuthFlowState {
  authCodeSent: boolean
  mobileVerified: boolean
  authKey: string
}

interface MobileAuthFlowActions {
  handleSendAuthCode: (phoneNumber: string) => Promise<{ success: boolean; errorMessage?: string; errorCode?: number }>
  handleVerifyAuthCode: (authCode: string) => Promise<{ success: boolean; errorMessage?: string }>
  reset: () => void
}

interface MobileAuthFlowTimers {
  resendTimer: number
  authCodeTimer: number
  canResend: boolean
}

export type MobileAuthFlowReturn = MobileAuthFlowState & MobileAuthFlowActions & MobileAuthFlowTimers & {
  /** 상태 기반 UI 파생용 */
  status: MobileAuthStatus
  /** 인증번호 발송 로딩 */
  isSending: boolean
  /** 인증번호 확인 로딩 */
  isVerifying: boolean
}

// ─── MobileAuthField 바인딩 타입 (useMobileAuthFieldProps → MobileAuthField 전달용) ───

export interface MobileAuthPhoneBinding {
  value: string
  onChange: (value: string) => void
  error: boolean
  disabled?: boolean
  label?: string
  placeholder?: string
  id?: string
}

export interface MobileAuthCodeBinding {
  value: string
  onChange: (value: string) => void
  error: boolean
  placeholder?: string
  id?: string
}

/** 훅 반환 + 폼 바인딩 + 콜백. 호출부에서 한 번만 조립해서 넘김 */
export interface MobileAuthBinding {
  status: MobileAuthStatus
  resendTimer: number
  authCodeTimer: number
  authCodeSent: boolean
  mobileVerified: boolean
  isSending: boolean
  isVerifying: boolean
  onSendCode: () => void
  onVerify: () => void
  phone: MobileAuthPhoneBinding
  authCode: MobileAuthCodeBinding
  sendError?: string | null
  verifyError?: string | null
}
