import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 구성원 초대 요청 — 서버 UserInviteRequestV1 (codegen Pick + eventRole 리터럴 보강) */
export type InsertInviteUserRequest = Pick<
  components['schemas']['UserInviteRequestV1'],
  | 'email'
  | 'userName'
  | 'mobileNo'
  | 'userRole'
  | 'orgnzNo'
  | 'officePosition'
  | 'officeDuty'
  | 'eventNo'
  | 'eventRole'
  | 'eventNickname'
> & {
  /** 행사 역할 코드 (eventNo 지정 시, 서버 규격: O·P) */
  eventRole?: 'O' | 'P'
}

/** 초대 재발송/철회 요청 — 서버 UserReinviteRequestV1 (codegen Pick) */
export type InviteManageRequest = Pick<
  components['schemas']['UserReinviteRequestV1'],
  'userClientNo'
>

/** 대표관리자 위임 대상 — OpenAPI `RepresentativeDelegationCandidateV1` */
export interface RepresentativeDelegationCandidate {
  userClientNo: number
  userCode: string
  userName: string
  /** ROLE=A(관리자) 고정 */
  userRole: 'A'
  orgnzNo: number
  orgnzName: string
  /** 직급 (OFFICE_POSITION codeId) */
  officePosition: string
  /** 직책 (OFFICE_DUTY codeId) */
  officeDuty: string
}

/** 대표관리자 권한 위임 요청 — 서버 RepresentativeDelegationRequestV1 (codegen Pick) */
export type UpdateRepresentativeDelegationRequest = Pick<
  components['schemas']['RepresentativeDelegationRequestV1'],
  'userClientNo'
>

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../user/manage/insertInviteUser — 구성원 초대 발송
 * @param data - 초대 요청 데이터 (이메일, 이름, 역할, 조직 등)
 * @returns void
 */
export const insertInviteUser = (data: InsertInviteUserRequest): Promise<void> =>
  apiPost('/user/manage/insertInviteUser', data)

/**
 * POST .../user/manage/updateReinviteUser — 구성원 재초대
 * @param data - 재초대 요청 데이터 (userClientNo)
 * @returns void
 */
export const updateReinviteUser = (data: InviteManageRequest): Promise<void> =>
  apiPost('/user/manage/updateReinviteUser', data)

/**
 * POST .../user/manage/updateCancelInvite — 구성원 초대철회
 * @param data - 초대철회 요청 데이터 (userClientNo)
 * @returns void
 */
export const updateCancelInvite = (data: InviteManageRequest): Promise<void> =>
  apiPost('/user/manage/updateCancelInvite', data)

/**
 * 대표관리자 위임 대상 조회 요청 — 서버 RepresentativeDelegationSearchRequestV1 (codegen Pick).
 * clientNo: O cross-client, R 자기 회사만. pageNum·pageSize 0이면 전체(상한 1000, server-docs).
 */
export type GetRepresentativeDelegationCandidatesRequest = Pick<
  components['schemas']['RepresentativeDelegationSearchRequestV1'],
  'clientNo' | 'pageNum' | 'pageSize'
>

/** 대표관리자 위임 후보 조회 응답 — OpenAPI `PageListRepresentativeDelegationCandidateV1` */
export interface GetRepresentativeDelegationCandidatesResponse {
  list: RepresentativeDelegationCandidate[]
  totalCount: number
  pageNum?: number
  pageSize?: number
}

/**
 * POST .../user/manage/getRepresentativeDelegationCandidateList — 대표관리자 위임 대상 목록 조회
 * @param data - clientNo(필수), pageNum·pageSize(0=전체)
 * @returns ROLE=A ∧ membership_status=A 위임 후보 페이징 목록
 */
export const getRepresentativeDelegationCandidateList = (
  data: GetRepresentativeDelegationCandidatesRequest
): Promise<GetRepresentativeDelegationCandidatesResponse> =>
  apiPost('/user/manage/getRepresentativeDelegationCandidateList', data)

/**
 * POST .../user/manage/updateRepresentativeDelegation — 대표관리자 권한 위임
 * @param data - 위임 요청 데이터 (userClientNo)
 * @returns void
 */
export const updateRepresentativeDelegation = (
  data: UpdateRepresentativeDelegationRequest
): Promise<void> =>
  apiPost('/user/manage/updateRepresentativeDelegation', data)

// ─── 구성원 상세 조회 ──────────────────────────────────────────────────────────

/** 구성원 상세 조회 요청 — 서버 UserDetailRequestV1 (codegen Pick) */
export type GetUserDetailRequest = Pick<
  components['schemas']['UserDetailRequestV1'],
  'userClientNo'
>

/**
 * 구성원 상세 응답 — PII 마스킹 정책 §7-2 적용
 * userName / email / mobileNo 는 @Masking 자동 적용, gender 는 평문 반환
 */
export interface UserDetailResponse {
  userNo: number
  userClientNo: number
  /** 구성원 코드 (U + 7자리) */
  userCode: string
  /** 이름 (NAME 마스킹) */
  userName: string
  /** 이메일 (EMAIL 마스킹) */
  email: string
  /** 휴대전화 (TEL 마스킹) */
  mobileNo: string
  /** 권한 코드 (O/R/A/U/P) */
  userRole: string
  orgnzNo: number
  orgnzName: string
  /** 성별 (M/F) — 평문 반환 */
  gender: string
  /** 직급 코드 (OFFICE_POSITION codeId) */
  officePosition: string
  /** 직책 코드 (OFFICE_DUTY codeId) */
  officeDuty: string
  /** 구성원 상태 (A/P/E/LR/L/IC) */
  membershipStatus: string
}

/**
 * POST .../user/manage/getUserDetail — 구성원 단건 상세 조회
 * @param data - 회사 구성원 번호
 * @returns 구성원 상세 정보 (PII 마스킹 적용)
 */
export const getUserDetail = (data: GetUserDetailRequest): Promise<UserDetailResponse> =>
  apiPost('/user/manage/getUserDetail', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type UserManageOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<RepresentativeDelegationCandidate, components['schemas']['RepresentativeDelegationCandidateV1']>>,
  ExpectTrue<KeysMatchServer<GetRepresentativeDelegationCandidatesResponse, components['schemas']['PageListRepresentativeDelegationCandidateV1']>>,
  ExpectTrue<KeysMatchServer<UserDetailResponse, components['schemas']['UserDetailResponseV1']>>,
]
