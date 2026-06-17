import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 · 코드 (서버 AUTH_TYPE_* 와 동일) ───────────────────────────────────

export const AUTH_TYPE_SIGNUP = 'SU' as const
export const AUTH_TYPE_FIND_ID = 'FI' as const
export const AUTH_TYPE_FIND_PW = 'FP' as const
export const AUTH_TYPE_CHANGE_PHONE = 'CP' as const
export const AUTH_TYPE_CHANGE_PW = 'CW' as const
export const AUTH_TYPE_MASK_UNLOCK = 'MU' as const

/** 공개 SMS (회원가입·아이디/비밀번호 찾기) */
export type AuthSmsPublicType =
  | typeof AUTH_TYPE_SIGNUP
  | typeof AUTH_TYPE_FIND_ID
  | typeof AUTH_TYPE_FIND_PW

/** 로그인 후 SMS (휴대폰·비밀번호 변경, PII 마스킹 해제 등) */
export type AuthSmsAuthedType =
  | typeof AUTH_TYPE_CHANGE_PHONE
  | typeof AUTH_TYPE_CHANGE_PW
  | typeof AUTH_TYPE_MASK_UNLOCK

export type AuthType = AuthSmsPublicType | AuthSmsAuthedType

export interface SmsAuthResult {
  /** 인증 유형 (서버 응답 code_id: SU / FI / FP / CP / CW / MU) */
  authType: string
  authKey: string
  expireSeconds: number
  resendWaitSeconds: number
}

export interface VerifySmsResult {
  verified: boolean
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/** 공개 SMS 발송 요청 — 서버 SendSmsAuthRequestV1 (codegen Pick + authType 리터럴 보강) */
export type InsertSmsAuthParams = Pick<
  components['schemas']['SendSmsAuthRequestV1'],
  'phoneNumber' | 'authType' | 'name' | 'email'
> & {
  authType: AuthSmsPublicType
}

/**
 * POST .../mobileAuth/insertSmsAuth — 공개 SMS 발송 (SU/FI/FP)
 * @param params - SMS 발송 요청 데이터
 * @returns SMS 인증 결과 (인증 키, 만료·재발송 대기 시간)
 */
export const insertSmsAuth = (params: InsertSmsAuthParams): Promise<SmsAuthResult> =>
  apiPost('/mobileAuth/insertSmsAuth', params)

/**
 * POST .../mobileAuth/updateSmsAuthVerify — SMS 인증번호 검증 (공개 API)
 * @param authKey - SMS 인증 키
 * @param authCode - 사용자가 입력한 인증번호
 * @param authType - 공개 인증 유형 (SU/FI/FP)
 * @returns 인증번호 검증 결과
 */
export const updateSmsAuthVerify = (
  authKey: string,
  authCode: string,
  authType: AuthSmsPublicType
): Promise<VerifySmsResult> =>
  apiPost('/mobileAuth/updateSmsAuthVerify', { authKey, authCode, authType })

/**
 * POST .../mobileAuth/insertAuthSmsAuth — 인증된 사용자 SMS 발송 (CP/CW/MU)
 * @param phoneNumber - 휴대전화번호
 * @param authType - 인증된 사용자 인증 유형 (CP/CW/MU)
 * @returns SMS 인증 결과 (인증 키, 만료·재발송 대기 시간)
 */
export const insertAuthSmsAuth = (
  phoneNumber: string,
  authType: AuthSmsAuthedType
): Promise<SmsAuthResult> =>
  apiPost('/mobileAuth/insertAuthSmsAuth', { phoneNumber, authType })

/**
 * POST .../mobileAuth/updateAuthSmsAuthVerify — 인증된 사용자 SMS 검증
 * @param authKey - SMS 인증 키
 * @param authCode - 사용자가 입력한 인증번호
 * @param authType - 인증된 사용자 인증 유형 (CP/CW/MU)
 * @returns 인증번호 검증 결과
 */
export const updateAuthSmsAuthVerify = (
  authKey: string,
  authCode: string,
  authType: AuthSmsAuthedType
): Promise<VerifySmsResult> =>
  apiPost('/mobileAuth/updateAuthSmsAuthVerify', { authKey, authCode, authType })

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type MobileAuthOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<SmsAuthResult, components['schemas']['SendSmsAuthResponseV1']>>,
  ExpectTrue<KeysMatchServer<VerifySmsResult, components['schemas']['VerifySmsAuthResponseV1']>>,
]
