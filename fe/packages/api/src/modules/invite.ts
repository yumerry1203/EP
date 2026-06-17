import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { LoginCompleteStepData } from './auth'

// ─── 타입 ────────────────────────────────────────────────────────────────────


/**
 * 초대 정보 응답 (InviteInfoResponseV1)
 * - registeredUser: true면 이미 가입된 사용자 → 이메일 인증 후 updateAcceptInvite(TEMP)
 * - expired: 초대 만료 여부
 */
export interface InviteInfoResponse {
  userInviteNo: number
  inviteName: string
  inviteEmail: string
  clientName: string
  orgnzName?: string | null
  /** 초대 권한 (A: 관리자, U: 일반사용자, P: 운영파트너) */
  inviteRole: 'A' | 'U' | 'P'
  registeredUser: boolean
  /** 초대 인증 토큰 — 이메일 인증 대체, 회원가입 시 전달 */
  inviteToken: string
  /** 행사 번호 (행사 초대 시) */
  eventNo?: number
  /** 행사 권한 (행사 초대 시) */
  eventRole?: string
  /** 행사 참가자명(별명) (행사 초대 시) */
  eventNickname?: string
  /** 초대 만료 여부 (서버 응답에 포함될 때) */
  expired?: boolean
}

/**
 * 비인증 초대 수락 응답 (InviteAcceptNoAuthResponseV1)
 * registeredUser=false 신규 가입 경로: 이 응답으로 회원가입 폼 pre-fill
 */
export interface InviteAcceptNoAuthResponse {
  userInviteNo: number
  inviteEmail: string
  inviteName: string
  clientName: string
  orgnzName?: string | null
  /** 초대 권한 (A: 관리자, U: 일반사용자, P: 운영파트너) */
  inviteRole: 'A' | 'U' | 'P'
  /** 신규 회원가입 필요 여부 (true=신규가입, false=기존 회원) */
  signupRequired: boolean
}

/** 초대 회원가입 약관 동의 항목 — 서버 TermsAgreeItemDtoV1 (codegen Pick) */
export type InviteTermsAgreeItem = Pick<
  components['schemas']['TermsAgreeItemDtoV1'],
  'termsNo' | 'version'
>

/**
 * 초대 신규 회원가입 요청 — 서버 InviteSignupRequestV1 (codegen Pick + gender 리터럴 보강).
 * birthDate: YYYYMMDD, 미래 일자 불가 — 서버 필수 (2026-05 spec 확정).
 */
export type InviteSignupRequest = Pick<
  components['schemas']['InviteSignupRequestV1'],
  | 'userInviteNo'
  | 'inviteToken'
  | 'userName'
  | 'mobileAuthKey'
  | 'password'
  | 'gender'
  | 'birthDate'
> & {
  /** 성별 (M: 남성, F: 여성) */
  gender: 'M' | 'F'
  /** 약관 동의 목록 ({ termsNo, version }) */
  termsAgreeList: InviteTermsAgreeItem[]
}

// ─── API 함수 ────────────────────────────────────────────────────────────────
// 인증 정책: getInviteInfo·updateAcceptInviteNoAuth·updateRejectInviteNoAuth·insertSignup → 비인증 (Gateway whitelist)
//            updateAcceptInvite·updateRejectInvite → TEMP 토큰 (Authorization: Bearer {tempToken})

/**
 * POST .../invite/getInviteInfo — 초대 정보 조회 (비인증)
 * 회사 영문명 + 초대 이메일로 초대 정보를 조회하고, inviteToken을 반환한다.
 * @param clientNameEnglish - 회사 영문명
 * @param inviteEmail - 초대 이메일
 * @returns 초대 정보 (inviteToken 포함)
 */
export const getInviteInfo = (clientNameEnglish: string, inviteEmail: string): Promise<InviteInfoResponse> =>
  apiPost('/invite/getInviteInfo', { clientNameEnglish, inviteEmail })

/**
 * POST .../invite/updateAcceptInviteNoAuth — 비인증 초대 수락 (registeredUser=false 경로)
 * 응답으로 회원가입 폼 pre-fill 정보 반환
 * @param userInviteNo - 초대 번호
 * @returns 회원가입 폼 pre-fill 정보
 */
export const updateAcceptInviteNoAuth = (userInviteNo: number): Promise<InviteAcceptNoAuthResponse> =>
  apiPost('/invite/updateAcceptInviteNoAuth', { userInviteNo })

/**
 * POST .../invite/updateRejectInviteNoAuth — 비인증 초대 거절
 * @param userInviteNo - 초대 번호
 * @returns void
 */
export const updateRejectInviteNoAuth = (userInviteNo: number): Promise<void> =>
  apiPost('/invite/updateRejectInviteNoAuth', { userInviteNo })

/**
 * POST .../invite/insertSignup — 초대 신규 회원가입 (비인증)
 * 완료 후 updateAcceptInvite(TEMP)로 로그인 처리
 * @param data - 회원가입 요청 데이터
 * @returns void
 */
export const insertSignup = (data: InviteSignupRequest): Promise<void> =>
  apiPost('/invite/insertSignup', data)

/**
 * 초대 수락 응답 — updateAcceptInvite
 * 서버가 LoginCompleteStepData 필드와 AT/RT를 평탄화(flat)해서 반환한다.
 * (LoginStepResponseV1의 nested stepData 형태가 아님에 주의)
 */
export type InviteAcceptLoginResponse = LoginCompleteStepData & {
  accessToken: string
  refreshToken: string
  expiresInSeconds?: number
  issuedAt?: string
}

/**
 * POST .../invite/updateAcceptInvite — 초대 수락 (TEMP 토큰)
 * registeredUser=true(이미 가입) 또는 insertSignup 완료 후 호출
 * 응답: InviteAcceptLoginResponse — LoginCompleteStepData + AT/RT 평탄화 구조
 * @param userInviteNo - 초대 번호
 * @returns 로그인 완료 데이터 (토큰 포함, 평탄화)
 */
export const updateAcceptInvite = (userInviteNo: number): Promise<InviteAcceptLoginResponse> =>
  apiPost('/invite/updateAcceptInvite', { userInviteNo })

/** 초대 거절 응답 (서버 InviteRejectResponseV1) */
export interface InviteRejectResponse {
  userInviteNo: number
  clientName?: string | null
  orgnzName?: string | null
}

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// InviteAcceptLoginResponse 는 FE 합성(LoginCompleteStepData 평탄화 + AT/RT) — 대응 스키마 없음, 가드 비대상.

export type InviteOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<InviteInfoResponse, components['schemas']['InviteInfoResponseV1']>>,
  ExpectTrue<KeysMatchServer<InviteAcceptNoAuthResponse, components['schemas']['InviteAcceptNoAuthResponseV1']>>,
  ExpectTrue<KeysMatchServer<InviteRejectResponse, components['schemas']['InviteRejectResponseV1']>>,
]

/**
 * POST .../invite/updateRejectInvite — 초대 거절 (TEMP 토큰)
 * @param userInviteNo - 초대 번호
 * @returns 거절 결과 (회사명, 조직명 포함)
 */
export const updateRejectInvite = (userInviteNo: number): Promise<InviteRejectResponse> =>
  apiPost('/invite/updateRejectInvite', { userInviteNo })
