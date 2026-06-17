import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'
import type { UserRoleCode } from './auth'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 서버 제공 구성원 상태 값. codeNickname 기준: ACTIVE·PENDING·EXPIRED·LEAVE_REQUESTED·LEFT·INVITE_CANCELED·REJECTED(초대거절, 재초대 가능) */
export const MEMBERSHIP_STATUS_VALUES = ['A', 'P', 'E', 'LR', 'L', 'IC', 'R'] as const
export type MembershipStatus = (typeof MEMBERSHIP_STATUS_VALUES)[number]

/** @deprecated MembershipStatus 사용 권장 */
export type MemberJoinStatus = MembershipStatus

/**
 * getUserList 등 목록 행. `membershipStatus`는 서버 코드(A/P/E/LR/L).
 * 가입 대기(`P`)인 경우 `daysUntilExpire`에 남은 일수가 담긴다(화면 표시용 "가입대기-7" 형태).
 * 초대 만료는 서버가 `E`를 직접 제공하므로 프론트에서 별도 파생 불필요.
 */
export interface MemberItem {
  userNo: number
  userClientNo: number
  userCode?: string
  userName: string
  email: string
  mobileNo?: string
  userRole?: UserRoleCode
  orgnzName?: string
  /** 공통코드 GENDER codeId */
  gender?: string
  officePosition?: string
  officeDuty?: string
  inviteDate?: string
  joinDate?: string | null
  membershipStatus: MembershipStatus
  /** `P`(가입대기)일 때 남은 일수. `null`이면 값 없음. 초대 만료 여부는 `membershipStatus === 'E'`로 판단. */
  daysUntilExpire?: number | null
}

/** getUserList/downloadExcelMemberList 검색 항목 searchKey (서버 UserSearchDto) */
export type UserSearchKey = 'USER_NAME' | 'EMAIL' | 'USER_CODE' | 'MOBILE_NO'

/**
 * 구성원 목록 검색 항목 (서버 UserSearchDto / BaseVO.searchList). 항목 OR 결합.
 * server-docs getUserList: USER_NAME/EMAIL/MOBILE_NO = 해시 equals(searchType 'E' only), USER_CODE = 'E'/'L'.
 */
export interface UserSearchDto {
  searchKey: UserSearchKey
  searchValue: string
  searchType?: 'E' | 'L'
}

/** 구성원 목록 조회 요청 — 서버 UserSearchRequestV1 (codegen Pick + 리터럴·배열·searchList 보강) */
export type MemberListRequest = Pick<
  components['schemas']['UserSearchRequestV1'],
  'orgnzNo' | 'userRole' | 'membershipStatus' | 'pageNum' | 'pageSize'
> & {
  /** 단일 역할 필터 — userRoleList 미지정(또는 빈 배열) 시 fallback으로 사용 */
  userRole?: UserRoleCode
  /** 역할 다중 필터 — non-empty이면 IN 절 우선, userRole 무시 */
  userRoleList?: UserRoleCode[]
  /** 단일 가입상태 필터 — membershipStatusList 미지정(또는 빈 배열) 시 fallback으로 사용 */
  membershipStatus?: MembershipStatus
  /** 가입 상태 다중 필터 — non-empty이면 OR 결합 우선, membershipStatus 무시 */
  membershipStatusList?: MembershipStatus[]
  /** 통합 검색 — 항목 OR 결합. USER_NAME/EMAIL=해시 equals(E), USER_CODE=E/L (server-docs getUserList) */
  searchList?: UserSearchDto[]
}

export type MemberListResponse = PageResponse<MemberItem>

/** 사용자 정보 수정 요청 — 서버 UserUpdateRequestV1 (codegen Pick + userRole 리터럴 보강. 현행 스펙에 `birthDate` 없음; 추가 시 본 타입·폼 동기화) */
export type UpdateUserRequest = Pick<
  components['schemas']['UserUpdateRequestV1'],
  'userClientNo' | 'userName' | 'gender' | 'userRole' | 'orgnzNo' | 'officePosition' | 'officeDuty'
> & { userRole: UserRoleCode }

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../user/manage/getUserList — 조직별 사용자 목록 조회
 * @param data - 구성원 목록 검색 조건 (조직번호, 역할, 상태 등)
 * @returns 구성원 목록 페이지 응답
 */
export const getUserList = (data: MemberListRequest): Promise<MemberListResponse> =>
  apiPost('/user/manage/getUserList', data)

/**
 * POST .../user/manage/updateUser — 사용자 정보 수정
 * @param data - 사용자 수정 요청 (`userClientNo` 필수 — NOT `userNo`)
 * @returns void
 */
export const updateUser = (data: UpdateUserRequest): Promise<void> =>
  apiPost('/user/manage/updateUser', data)

/**
 * POST .../user/manage/updateProcessLeave — 탈퇴 처리
 * @param userClientNo - 탈퇴 처리할 구성원 관계 번호 (OpenAPI `UserLeaveRequestV1`)
 * @returns void
 */
export const updateProcessLeave = (userClientNo: number): Promise<void> =>
  apiPost('/user/manage/updateProcessLeave', { userClientNo })

/**
 * POST .../user/manage/updateCancelLeave — 탈퇴 철회
 * @param userClientNo - 탈퇴 철회할 구성원 관계 번호 (OpenAPI `UserLeaveRequestV1`)
 * @returns void
 */
export const updateCancelLeave = (userClientNo: number): Promise<void> =>
  apiPost('/user/manage/updateCancelLeave', { userClientNo })

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type MemberOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<MemberItem, components['schemas']['UserListDtoV1']>>,
  ExpectTrue<KeysMatchServer<UserSearchDto, components['schemas']['SearchDto']>>,
]
