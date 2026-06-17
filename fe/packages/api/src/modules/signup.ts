import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

export interface SignupTermsItem {
  termsNo: number
  /** 약관 코드 (TERMS_SERVICE / TERMS_PRIVACY 등) */
  termsCode: string
  termsName: string
  termsTitle: string
  version: string
  requiredYn: 'Y' | 'N'
  contentYn: 'Y' | 'N'
  content?: string
}

export interface SignupTermsResponse {
  screenCode: string
  termsList: SignupTermsItem[]
}

export interface BizAuthVerifyResponse {
  bizAuthKey: string
  expireSeconds: number
}

/** 약관 동의 항목 — 서버 TermsAgreeItemDtoV1 (codegen Pick) */
export type TermsAgreeItem = Pick<
  components['schemas']['TermsAgreeItemDtoV1'],
  'termsNo' | 'version'
>

/**
 * 회원가입 요청 — 서버 ClientSignupRequestV1 (codegen Pick + 보강).
 * gender 리터럴('M'|'F')·zipCode required(FE 폼 계약) 재선언, termsAgreeList 는 FE DTO.
 */
export type InsClientRequest = Pick<
  components['schemas']['ClientSignupRequestV1'],
  | 'bizAuthKey'
  | 'mobileAuthKey'
  | 'clientName'
  | 'clientNameEnglish'
  | 'representativeTelephoneNumber'
  | 'zipCode'
  | 'address'
  | 'addressDetail'
  | 'userName'
  | 'email'
  | 'gender'
  | 'birthDate'
  | 'password'
> & {
  /** 성별 (M: 남성, F: 여성) */
  gender: 'M' | 'F'
  zipCode: string
  termsAgreeList: TermsAgreeItem[]
}

export interface InsClientResponse {
  clientNo: number
  clientCode: string
  userNo: number
  userCode: string
  userClientNo: number
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../signup/getTermsList — 회원가입 약관 목록 조회 (공개 API)
 * @returns 화면 코드 및 약관 목록
 */
export const getTermsList = (): Promise<SignupTermsResponse> =>
  apiPost('/signup/getTermsList', { includeContent: true })

/**
 * POST .../signup/getVerifyBizAuth — 사업자 진위확인 (공개 API)
 * @param bizRegNo - 사업자등록번호
 * @param representativeName - 대표자 성명
 * @param bizStartDate - 개업일
 * @param clientNameEnglish - 회사 영문명 (서버 필수)
 * @returns 사업자 인증 키 및 만료 시간
 */
export const getVerifyBizAuth = (
  bizRegNo: string,
  representativeName: string,
  bizStartDate: string,
  clientNameEnglish: string
): Promise<BizAuthVerifyResponse> =>
  apiPost('/signup/getVerifyBizAuth', { bizRegNo, representativeName, bizStartDate, clientNameEnglish })

/**
 * POST .../signup/insertClient — 회사 및 사용자 회원가입 (공개 API)
 * @param params - 회원가입 요청 데이터
 * @returns 생성된 회사 및 사용자 정보
 */
export const insertClient = (params: InsClientRequest): Promise<InsClientResponse> =>
  apiPost('/signup/insertClient', params)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type SignupOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<SignupTermsItem, components['schemas']['TermsItem']>>,
  ExpectTrue<KeysMatchServer<SignupTermsResponse, components['schemas']['TermsListResponseV1']>>,
  ExpectTrue<KeysMatchServer<BizAuthVerifyResponse, components['schemas']['BizAuthVerifyResponseV1']>>,
  ExpectTrue<KeysMatchServer<InsClientResponse, components['schemas']['ClientSignupResponseV1']>>,
]
