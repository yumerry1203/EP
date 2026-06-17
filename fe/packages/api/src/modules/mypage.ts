import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'

// ─── 타입 ─────────────────────────────────────────────────────────────────────

/** 마이페이지 소속회사 항목 (서버 ClientInfoDtoV1) */
export interface MyInfoClientItem {
  /** 소속명 (회사명 > 조직명1 > 조직명2) */
  affiliationName: string
  /** 소속조직명 (가장 하위 레벨 조직명, 조직 미가입 시 없음) */
  orgnzName?: string
  clientNo: number
  /** 소속조직 번호 (조직 미가입 시 없음) */
  orgnzNo?: number
  /** 소속 회사의 보유 권한 (공통코드 ROLE codeId: O/R/A/U/P) */
  userRole: string
  /** 멤버십 상태 (공통코드 MEMBERSHIP_STATUS codeId) */
  membershipStatus: string
  /** 탈퇴 신청 가능 여부 */
  leaveRequestAvailable: boolean
  /** 현재 세션에서 선택된 회사 여부 */
  currentClient: boolean
}

/** 회원정보 조회 응답 (getMyInfo) */
export interface MyInfoResponse {
  userName: string
  /** 이메일 (PII 마스킹 적용 — 예: a****@example.com) */
  email: string
  /** 휴대전화번호 (PII 마스킹 적용 — 예: 010-****-5678) */
  mobileNo: string
  gender?: 'M' | 'F'
  /** 생년월일 (YYYYMMDD 8자리) */
  birthDate?: string
  clientList: MyInfoClientItem[]
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../mypage/getMyInfo — 회원정보 조회
 * @returns 회원정보 응답 (이름, 이메일, 소속 회사 목록 등)
 */
export const getMyInfo = (): Promise<MyInfoResponse> =>
  apiPost('/mypage/getMyInfo')

/**
 * POST .../mypage/updateProfile — 이름·성별·생년월일 변경. 서버가 갱신된 회원정보를 반환
 * @param params - 변경할 프로필 데이터 (userName, gender, birthDate). birthDate 는 YYYYMMDD 8자리, 미입력 시 변경 안함
 * @returns 갱신된 회원정보
 */
export const updateProfile = (params: {
  userName?: string
  gender?: string
  birthDate?: string
}): Promise<MyInfoResponse> =>
  apiPost('/mypage/updateProfile', params)

/**
 * POST .../mypage/updateChangePassword — 비밀번호 변경
 * @param params - 비밀번호 변경 데이터 (현재·신규·확인)
 * @returns void
 */
export const updateChangePassword = (params: {
  currentPassword: string
  newPassword: string
  confirmPassword: string
}): Promise<void> =>
  apiPost('/mypage/updateChangePassword', params)

/**
 * POST .../mypage/insertLeaveRequest — 조직탈퇴신청
 * @param clientNo - 탈퇴 신청할 회사 번호
 * @returns void
 */
export const insertLeaveRequest = (clientNo: number): Promise<void> =>
  apiPost('/mypage/insertLeaveRequest', { clientNo })

/**
 * POST .../mypage/updateChangePhone — 휴대전화번호 변경 (선행: insertAuthSmsAuth -> updateAuthSmsAuthVerify)
 * @param authKey - SMS 인증 완료 후 발급된 인증키
 * @returns void
 */
export const updateChangePhone = (authKey: string): Promise<void> =>
  apiPost('/mypage/updateChangePhone', { authKey })

// ─── 행사 초대 관련 (moggoji 앱용) ───────────────────────────────────────────

/** 행사 초대 수락 응답 (updateAcceptEventInvite) */
export interface EventInviteAcceptResponse {
  /** 행사코드 (최대 8자) */
  eventCode: string
  eventTitle: string
  /** 단체복 수집 필요 여부 */
  uniformRequired: boolean
  /** 단체복 카테고리명 (uniformRequired=true 시) */
  uniformCategoryName?: string
  /** 단체복 입력마감일 YYYYMMDD */
  uniformInputDeadlineDate?: string
  /** 단체복 옵션 목록 */
  uniformOptionList?: Array<{ optionNo: number; optionName: string; sortOrder?: number }>
}

/**
 * POST .../mypage/updateAcceptEventInvite — 행사 초대 수락
 * @param eventCode - 수락할 행사코드
 * @returns 초대 수락 결과 (단체복 수집 여부 등)
 */
export const updateAcceptEventInvite = (eventCode: string): Promise<EventInviteAcceptResponse> =>
  apiPost('/mypage/updateAcceptEventInvite', { eventCode })

/**
 * POST .../mypage/updateRejectEventInvite — 행사 초대 거절
 * @param eventCode - 거절할 행사코드
 * @returns void
 */
export const updateRejectEventInvite = (eventCode: string): Promise<void> =>
  apiPost('/mypage/updateRejectEventInvite', { eventCode })

// ─── 회사별 행사 요약 (moggoji 앱용) ───────────────────────────────────────────

/** 회사별 행사 요약 항목 (서버 MyClientEventSummaryDtoV1) */
export interface MyClientEventSummaryDtoV1 {
  clientName: string
  clientCode: string
  clientNo: number
  orgnzName?: string
  orgnzCode?: string
  orgnzNo?: number
  invitedEventCount: number
  participatedEventCount: number
  notParticipatedEventCount: number
}

/**
 * POST .../mypage/getMyClientEventSummaryList — 회사별 행사 요약 목록 조회
 * @returns 회사별 행사 요약 목록 페이지 응답
 */
export const getMyClientEventSummaryList = (): Promise<PageResponse<MyClientEventSummaryDtoV1>> =>
  apiPost('/mypage/getMyClientEventSummaryList')

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type MypageOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<MyInfoClientItem, components['schemas']['ClientInfoDtoV1']>>,
  ExpectTrue<KeysMatchServer<MyInfoResponse, components['schemas']['MyInfoResponseV1']>>,
  ExpectTrue<KeysMatchServer<MyClientEventSummaryDtoV1, components['schemas']['MyClientEventSummaryDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventInviteAcceptResponse, components['schemas']['EventInviteAcceptResponseV1']>>,
]
