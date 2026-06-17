import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/**
 * 약관 항목 (termsController.html getTermsList 응답 스펙)
 *
 * @see api-docs/docs-api/biz/terms/termsController.html
 */
export interface TermsItem {
  /** 약관 번호 */
  termsNo: number
  /** 약관 코드 (T001, T002, ...) */
  termsCode: string
  /** 약관 명 */
  termsName: string
  /** 약관 제목 (필수: '[필수] 약관명', 선택: '약관명') */
  termsTitle: string
  /** 약관 버전 */
  version: string
  /** 필수 여부 */
  requiredYn: 'Y' | 'N'
  /** 약관 전문 여부 (Y: 전문 있음, N: 제목만) */
  contentYn: 'Y' | 'N'
  /** 약관 전문 (includeContent=true 이고 contentYn='Y' 인 경우) */
  content?: string | null
  /** 동의 여부 (로그인 사용자에게만 반환, 비인증 조회 시 없음) */
  agreeYn?: 'Y' | 'N'
  /** 동의 일시 (ISO 8601, 동의한 경우) */
  agreedAt?: string
}

export interface TermsListResponse {
  screenCode: string
  termsList: TermsItem[]
}

export interface TermsDetailResponse {
  termsNo: number
  termsCode: string
  termsName: string
  version: string
  contentYn: 'Y' | 'N'
  content: string | null
}

export interface TermsReagreeItem {
  termsNo: number
  termsCode: string
  termsName: string
  version: string
  requiredYn: string
  contentYn: string
}

/** POST /terms/getCheckReagree — 응답 본문 (OpenAPI 확정: `reagreeTermsList`) */
export interface TermsReagreeCheckResponse {
  reagreeRequired: boolean
  reagreeTermsList?: TermsReagreeItem[] | null
}

/** 약관 버전 목록 조회 요청 — 서버 TermsVersionListRequestV1 (codegen Pick) */
export type TermsVersionListRequest = Pick<
  components['schemas']['TermsVersionListRequestV1'],
  'termsCode' | 'pageNum' | 'pageSize'
>

/** 약관 버전 항목 — OpenAPI TermsVersionResponseV1 */
export interface TermsVersionItem {
  termsNo: number
  termsCode: string
  termsName: string
  version: string
  requiredYn: 'Y' | 'N'
  content: string | null
  contentYn: 'Y' | 'N'
  /** 최신 버전 여부 */
  latestYn: 'Y' | 'N'
  /** 사용 여부 */
  useYn: 'Y' | 'N'
  /** 등록 일시 (ISO 8601) */
  regAt: string
}

/** POST /terms/getTermsVersionList — 응답 본문 (OpenAPI PageListTermsVersionResponseV1) */
export interface TermsVersionListResponse {
  list: TermsVersionItem[]
  totalCount: number
  pageNum?: number
  pageSize?: number
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../terms/getTermsList — 약관 목록 조회 (공개 API)
 * @param screenCode - 화면 코드
 * @param includeContent - true이면 termsList[].content 포함 (기본 false)
 * @returns 약관 목록
 */
export const getTermsList = (screenCode: string, includeContent?: boolean): Promise<TermsListResponse> =>
  apiPost('/terms/getTermsList', { screenCode, ...(includeContent !== undefined && { includeContent }) })

/**
 * POST .../terms/getTermsDetail — 약관 전문 조회 (인증 필요 시 Authorization 헤더)
 * @param termsNo - 약관 번호
 * @returns 약관 상세 (전문 포함)
 */
export const getTermsDetail = (termsNo: number): Promise<TermsDetailResponse> =>
  apiPost('/terms/getTermsDetail', { termsNo })

/**
 * POST .../terms/getCheckReagree — 재동의 필요 체크 (ACCESS_TOKEN 필수)
 * @param screenCode - 화면 코드
 * @returns 재동의 필요 여부 및 재동의 대상 약관 목록
 */
export const getCheckReagree = (screenCode: string): Promise<TermsReagreeCheckResponse> =>
  apiPost('/terms/getCheckReagree', { screenCode })

/**
 * POST .../terms/getTermsVersionList — 약관 코드별 버전 목록 조회 (공개 API)
 * @param data - termsCode(필수, 예: 'PERSONAL_INFO'), pageNum·pageSize(선택)
 * @returns 해당 약관의 버전별 목록 (최신 여부·사용 여부 포함)
 */
export const getTermsVersionList = (
  data: TermsVersionListRequest
): Promise<TermsVersionListResponse> =>
  apiPost('/terms/getTermsVersionList', data)

/**
 * POST .../terms/insertAgreeTerms — 로그인 후 약관 재동의 (ACCESS_TOKEN 필수)
 *
 * 서버 스펙: `{ termsAgreeList: [{ termsNo, version }] }` 구조.
 * `insertClient`(신규가입)와 동일한 구조이며, 버전 정보를 함께 전송한다.
 * @param items - 동의할 약관 목록 (약관 번호 + 버전)
 * @returns void
 */
export const insertAgreeTerms = (
  items: Array<{ termsNo: number; version: string }>
): Promise<void> =>
  apiPost('/terms/insertAgreeTerms', { termsAgreeList: items })

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type TermsOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<TermsItem, components['schemas']['TermsItem']>>,
  ExpectTrue<KeysMatchServer<TermsListResponse, components['schemas']['TermsListResponseV1']>>,
  ExpectTrue<KeysMatchServer<TermsDetailResponse, components['schemas']['TermsDetailResponseV1']>>,
  ExpectTrue<KeysMatchServer<TermsReagreeItem, components['schemas']['TermsReagreeItem']>>,
  ExpectTrue<KeysMatchServer<TermsReagreeCheckResponse, components['schemas']['TermsReagreeCheckResponseV1']>>,
  ExpectTrue<KeysMatchServer<TermsVersionItem, components['schemas']['TermsVersionResponseV1']>>,
  ExpectTrue<KeysMatchServer<TermsVersionListResponse, components['schemas']['PageListTermsVersionResponseV1']>>,
]
