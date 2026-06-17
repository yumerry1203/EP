import type { components } from '../generated/openapi'
import { apiPost, apiPostBlob, apiPostFormData } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { UserRoleCode } from './auth'
import type { PageResponse } from '../types/api'
import type { UploadFailRow, UploadPayloadResponse } from '../types/excel-upload'

// ─── 참가 상태·권한 ────────────────────────────────────────────────────────────

/** 행사 참가 상태 */
export type ParticipationStatusCode = 'W' | 'P' | 'NP' | 'L'

/** 행사 권한 (O: 행사운영자, P: 참가자) */
export type EventRole = 'O' | 'P'

// ─── 대시보드 타입 ──────────────────────────────────────────────────────────────

/** 행사 참가자 대시보드 탭 카운트 (서버 EventParticipantTabCountV1) */
export interface EventParticipantTabCountV1 {
  award: number
  vip: number
}

/** 행사 참가자 대시보드 응답 (서버 EventParticipantDashboardResponseV1) */
export interface EventParticipantDashboardResponseV1 {
  totalOperatorCount: number
  totalParticipantCount: number
  waitingOperatorCount: number
  waitingParticipantCount: number
  participatingOperatorCount: number
  participatingParticipantCount: number
  notParticipatingOperatorCount: number
  notParticipatingParticipantCount: number
  /** AIR 교통수단 존재 여부 (여권 컬럼 노출 조건) */
  passportEnabledYn: 'Y' | 'N'
  /** 연회(BQ) 일정 존재 시 Y — 수상탭 노출 조건 */
  awardTabVisibleYn: 'Y' | 'N'
  /** 항상 Y — VIP탭 노출 조건 */
  vipTabVisibleYn: 'Y' | 'N'
  /** 탭별 인원 카운트 */
  tabCount: EventParticipantTabCountV1
}

// ─── 단체복 타입 ────────────────────────────────────────────────────────────────

/** 단체복 옵션 DTO — 등록 요청용 (서버 UniformOptionDtoV1) */
export interface UniformOptionDtoV1 {
  /** 단체복 옵션 번호 (기존 옵션 유지 시 전달, 미전달 시 신규 등록) */
  uniformOptionNo?: number
  /** 단체복 옵션명 (필수, 최대 50자) */
  optionName: string
}

/** 단체복 옵션 DTO — 조회 응답용 (uniformOptionNo 필수, 서버 UniformOptionDtoV1) */
export interface UniformOptionResponseDtoV1 {
  /** 단체복 옵션 번호 (필수 — 수정 시 파라미터로 함께 요청) */
  uniformOptionNo: number
  /** 단체복 옵션명 */
  optionName: string
}

/** 단체복 충돌 항목 DTO (서버 UniformConflictDtoV1) */
export interface UniformConflictDtoV1 {
  userClientNo: number
  nickname: string
  optionName: string
}

/** 단체복 설정 등록 요청 — 서버 EventUniformSettingCreateRequestV1 (codegen Pick + 리터럴·중첩 DTO 보강) */
export type EventUniformSettingCreateRequestV1 = Pick<
  components['schemas']['EventUniformSettingCreateRequestV1'],
  'eventCode' | 'uniformCategoryName' | 'uniformDeadlineSameYn' | 'uniformInputDeadlineDate'
> & {
  /** 단체복 옵션 목록 (필수, 최소 1개, 최대 100개) — FE 중첩 DTO */
  optionList: UniformOptionDtoV1[]
  /** 입력마감일 초대마감일 동일여부 (Y: 동일, N: 별도 설정) */
  uniformDeadlineSameYn: 'Y' | 'N'
}

/** 단체복 등록 결과 (서버 EventUniformSettingCreateResponseV1) */
export interface EventUniformSettingCreateResponseV1 {
  completed: boolean
  removedParticipantList: UniformConflictDtoV1[]
}

/** 단체복 설정 조회 응답 (서버 EventUniformSettingResponseV1) */
export interface EventUniformSettingResponseV1 {
  /** 단체복 명칭 (미등록 시 null) */
  uniformCategoryName: string | null
  /** 단체복 옵션 목록 (미등록 시 null) — uniformOptionNo 필수(조회 응답), 수정 시 파라미터로 함께 요청 */
  optionList: UniformOptionResponseDtoV1[] | null
  uniformDeadlineSameYn: 'Y' | 'N'
  uniformInputDeadlineDate: string | null
}

// ─── 참가자 목록 타입 ──────────────────────────────────────────────────────────

/**
 * 참가자 목록 `searchList` 항목 (서버 SearchDto / BaseVO.searchList)
 * — NICKNAME·EMAIL·MOBILE_NO 는 서버에서 PII §8 해시·last4 로 치환
 */
export interface EventParticipantSearchListItemV1 {
  searchKey: 'NICKNAME' | 'EMAIL' | 'MOBILE_NO'
  searchValue: string
  /** E=정확(기본), L=LIKE */
  searchType?: 'E' | 'L'
}

/** 행사 참가자 목록 조회 요청 — 서버 EventParticipantSearchRequestV1 (codegen Pick + 리터럴·배열·searchList 보강) */
export type EventParticipantSearchRequestV1 = Pick<
  components['schemas']['EventParticipantSearchRequestV1'],
  | 'eventCode'
  | 'tabType'
  | 'nickname'
  | 'userCode'
  | 'participationStatus'
  | 'eventRole'
  | 'orgnzNo'
  | 'orgnzNoList'
  | 'officePosition'
  | 'officePositionList'
  | 'officeDuty'
  | 'officeDutyList'
  | 'uniformOptionNoList'
  | 'pageNum'
  | 'pageSize'
> & {
  /** 탭 유형 (ALL: 전체, VIP: VIP탭, AWARD: 수상자탭) */
  tabType?: 'ALL' | 'VIP' | 'AWARD'
  participationStatus?: ParticipationStatusCode
  participationStatusList?: ParticipationStatusCode[]
  eventRole?: EventRole
  eventRoleList?: EventRole[]
  /** PII 통합검색 (참가자명·이메일·휴대전화 등) */
  searchList?: EventParticipantSearchListItemV1[]
}

/** 행사 참가자 목록 항목 (서버 EventParticipantListDtoV1 — 런타임에 마스킹·미입력 시 null 가능 필드 반영) */
export interface EventParticipantListDtoV1 {
  userCode: string
  nickname: string | null
  participationStatus: ParticipationStatusCode
  eventRole: EventRole
  orgnzName: string
  /** 사용자 권한 — 공통코드 ROLE codeId (O/R/A/U/P) */
  userRole: UserRoleCode
  officePosition: string
  officeDuty: string
  /** 성별 — 공통코드 GENDER codeId */
  gender: string
  /** 단체복 표시용 텍스트 (예: "상의: L, 하의: M"). 미선택 시 null */
  uniformInfo: string | null
  email: string
  mobileNo: string
  /** VIP 여부 (Y/N) */
  vipYn: 'Y' | 'N'
  /** 객실배정상태 — 공통코드 ROOM_ASSIGNMENT_STATUS codeId (N=미배정/T=임시배정/C=배정완료). 숙박 없는 행사는 null */
  roomAssignmentStatus: string | null
  /** 여권 영문 이름. AIR 교통수단 없는 행사는 null */
  passportFirstName: string | null
  /** 여권 영문 성. AIR 교통수단 없는 행사는 null */
  passportLastName: string | null
  /** 여권 만료일. AIR 교통수단 없는 행사는 null */
  passportExpireDate: string | null
  /** 수상 여부 (Y/N) */
  awardYn: 'Y' | 'N'
  /** 수상품 유형 — 공통코드 AWARD_ITEM_TYPE codeId. awardYn=N이면 null */
  awardItemType: string | null
  /** 수상품명. awardYn=N이면 null */
  awardItemName: string | null
  /** 달성 여부 (Y/N) */
  achievementYn: 'Y' | 'N'
  /** 달성 구분. achievementYn=N이면 null */
  achievementDivision: string | null
  inviteDate: string | null
  inviteDeadlineDate: string | null
  lastAnswerDate: string | null
  userClientNo: number
}

// ─── 참가자 상세 타입 ─────────────────────────────────────────────────────────

/** 행사 참가자 상세 응답 (서버 EventParticipantDetailResponseV1) */
export interface EventParticipantDetailResponseV1 {
  userCode: string
  userName: string
  email: string
  mobileNo: string
  /** 성별 — 공통코드 GENDER codeId */
  gender: string
  orgnzName: string
  officePosition: string
  officeDuty: string
  /** 사용자 권한 — 공통코드 ROLE codeId (O/R/A/U/P) */
  userRole: UserRoleCode
  userClientNo: number
  /** 참가자명(별명) */
  nickname: string
  /** 행사 권한 (O/P) */
  eventRole: EventRole
  /** 참가 상태 */
  participationStatus: ParticipationStatusCode
  lastAnswerDate: string | null
  /** VIP 여부 */
  vipYn: 'Y' | 'N'
  /** 수상 여부 */
  awardYn: 'Y' | 'N'
  /** 수상품 유형 — 공통코드 AWARD_ITEM_TYPE codeId */
  awardItemType: string | null
  /** 수상품명 */
  awardItemName: string | null
  /** 달성 여부 */
  achievementYn: 'Y' | 'N'
  /** 달성 구분 */
  achievementDivision: string | null
  /** 여권 영문 이름 */
  passportFirstName: string | null
  /** 여권 영문 성 */
  passportLastName: string | null
  /** 여권 만료일 */
  passportExpireDate: string | null
  /** 단체복 옵션 번호 */
  uniformOptionNo: number | null
  /** 여권 활성화 여부 */
  passportEnabledYn: 'Y' | 'N'
  /** 수상 탭 표시 여부 */
  awardTabVisibleYn: 'Y' | 'N'
}

/** 행사 참가자 상세 수정 요청 — 서버 EventParticipantDetailUpdateRequestV1 (codegen Pick + 리터럴 스칼라 보강) */
export type EventParticipantDetailUpdateRequestV1 = Pick<
  components['schemas']['EventParticipantDetailUpdateRequestV1'],
  | 'eventCode'
  | 'userClientNo'
  | 'nickname'
  | 'eventRole'
  | 'participationStatus'
  | 'vipYn'
  | 'awardYn'
  | 'awardItemType'
  | 'awardItemName'
  | 'achievementYn'
  | 'achievementDivision'
  | 'passportFirstName'
  | 'passportLastName'
  | 'passportExpireDate'
  | 'uniformOptionNo'
> & {
  /** 행사권한 O/P (선택) */
  eventRole?: EventRole
  /** 참가상태 (선택) */
  participationStatus?: ParticipationStatusCode
  /** VIP 여부 (선택) */
  vipYn?: 'Y' | 'N'
  /** 수상 여부 (선택) */
  awardYn?: 'Y' | 'N'
  /** 달성 여부 (선택) */
  achievementYn?: 'Y' | 'N'
}

// ─── 초대 타입 ────────────────────────────────────────────────────────────────

/** 행사 참가자 초대 요청 — 서버 EventParticipantInviteRequestV1 (codegen Pick + eventRole 리터럴 보강) */
export type EventParticipantInviteRequestV1 = Pick<
  components['schemas']['EventParticipantInviteRequestV1'],
  'eventCode' | 'userCode' | 'userName' | 'eventRole' | 'inviteDeadlineDate' | 'nickname'
> & {
  /** 행사권한 O/P (필수) */
  eventRole: EventRole
}

/** 행사 참가자 초대 응답 (서버 EventParticipantInviteResponseV1) */
export interface EventParticipantInviteResponseV1 {
  /** 구성원번호 */
  userClientNo: number
  /** 초대번호 */
  userInviteNo: number
  /** 유효 초대마감일 (YYYYMMDD, 행사마감일 적용 시 변경될 수 있음) */
  effectiveInviteDeadlineDate?: string
}

/** 초대 철회 요청 — 서버 EventParticipantInviteCancelRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventParticipantInviteCancelRequestV1 = Pick<
  components['schemas']['EventParticipantInviteCancelRequestV1'],
  'eventCode' | 'userClientNoList'
>

/** 초대 철회 응답 (서버 EventParticipantInviteCancelResponseV1) */
export interface EventParticipantInviteCancelResponseV1 {
  /** 철회 성공 건수 */
  cancelledCount: number
  /** 이미 수락/거절되어 철회 불가 대상 목록 */
  skippedList: number[]
}

// ─── 일괄 변경 요청 타입 ────────────────────────────────────────────────────────

/** 참가상태 일괄 변경 요청 — 서버 EventParticipantBulkStatusRequestV1 (codegen Pick + 리터럴 보강) */
export type EventParticipantBulkStatusRequestV1 = Pick<
  components['schemas']['EventParticipantBulkStatusRequestV1'],
  'eventCode' | 'userClientNoList' | 'participationStatus'
> & { participationStatus: ParticipationStatusCode }

/** 행사 권한 일괄 변경 요청 — 서버 EventParticipantBulkRoleRequestV1 (codegen Pick + 리터럴 보강) */
export type EventParticipantBulkRoleRequestV1 = Pick<
  components['schemas']['EventParticipantBulkRoleRequestV1'],
  'eventCode' | 'userClientNoList' | 'eventRole'
> & { eventRole: EventRole }

/** 단체복 일괄 변경 요청 — 서버 EventParticipantBulkUniformRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventParticipantBulkUniformRequestV1 = Pick<
  components['schemas']['EventParticipantBulkUniformRequestV1'],
  'eventCode' | 'userClientNoList' | 'uniformOptionNo' | 'reasonText'
>

// ─── 파일 업로드 응답 타입 (OpenAPI UploadPayloadResponse / UploadFailRow) ───

/** 엑셀 업로드 실패 행 — OpenAPI `UploadFailRow` */
export type UploadFailRowV1 = UploadFailRow

/**
 * 행사 참가자 파일 엑셀 업로드 응답 — OpenAPI `UploadPayloadResponse`
 * (`uploadExcelEventParticipantInvite` | `uploadExcelEventParticipantInfo` 공통.
 *  운영자 전용 `uploadExcelEventOperator`는 통합 후 폐기 — eventRole은 엑셀 행 단위로 입력)
 */
export type ExcelUploadResponseV1 = UploadPayloadResponse

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../event/participant/getEventParticipantDashboard — 참가자 대시보드
 * @param eventCode - 행사코드
 * @returns 참가자 대시보드 응답
 */
export const getEventParticipantDashboard = (
  eventCode: string
): Promise<EventParticipantDashboardResponseV1> =>
  apiPost('/event/participant/getEventParticipantDashboard', { eventCode })

/**
 * POST .../event/participant/getEventParticipantList — 참가자 목록 조회
 * @param data - 요청 데이터
 * @returns 참가자 목록 페이지 응답
 */
export const getEventParticipantList = (
  data: EventParticipantSearchRequestV1
): Promise<PageResponse<EventParticipantListDtoV1>> =>
  apiPost('/event/participant/getEventParticipantList', data)

/**
 * POST .../event/participant/updateBulkParticipationStatus — 참가상태 일괄 변경
 * (2026-06-05: /admin/ 접두 제거, webAdmin·appUser 공통 경로 통일)
 */
export const updateBulkParticipationStatus = (
  data: EventParticipantBulkStatusRequestV1
): Promise<void> =>
  apiPost('/event/participant/updateBulkParticipationStatus', data)

/**
 * POST .../event/participant/updateBulkEventRole — 행사 권한 일괄 변경
 * (2026-06-05: /admin/ 접두 제거, webAdmin·appUser 공통 경로 통일)
 */
export const updateBulkEventRole = (data: EventParticipantBulkRoleRequestV1): Promise<void> =>
  apiPost('/event/participant/updateBulkEventRole', data)

/**
 * POST .../event/uniform/admin/updateBulkParticipantUniform — 단체복 일괄 변경
 * @param data - 요청 데이터
 * @returns void
 */
export const updateBulkParticipantUniform = (
  data: EventParticipantBulkUniformRequestV1
): Promise<void> =>
  apiPost('/event/uniform/admin/updateBulkParticipantUniform', data)

// 본인(self) 단체복·옵션일정 선택 self 엔드포인트는 `@repo/api/event-participant-self`
// (`updateParticipantUniform`·`updateScheduleOption`)에 단일 정의. mypage/updateMyUniform 폐지 대체.

/**
 * POST .../event/uniform/admin/insertEventUniformSetting — 단체복 설정 등록
 * @param data - 요청 데이터
 * @returns 단체복 등록 결과 (충돌 목록 포함)
 */
export const insertEventUniformSetting = (
  data: EventUniformSettingCreateRequestV1
): Promise<EventUniformSettingCreateResponseV1> =>
  apiPost('/event/uniform/admin/insertEventUniformSetting', data)

/**
 * POST .../event/uniform/admin/getEventUniformSetting — 단체복 설정 조회
 * @param eventCode - 행사코드
 * @returns 단체복 설정 응답
 */
export const getEventUniformSetting = (
  eventCode: string
): Promise<EventUniformSettingResponseV1> =>
  apiPost('/event/uniform/admin/getEventUniformSetting', { eventCode })

/**
 * POST .../event/participant/getEventParticipantDetail — 참가자 상세 조회
 * @param eventCode - 행사코드
 * @param userClientNo - 구성원번호
 * @returns 참가자 상세 응답
 */
export const getEventParticipantDetail = (
  eventCode: string,
  userClientNo: number
): Promise<EventParticipantDetailResponseV1> =>
  apiPost('/event/participant/getEventParticipantDetail', { eventCode, userClientNo })

/**
 * POST .../event/participant/updateEventParticipantDetail — 참가자 상세 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventParticipantDetail = (
  data: EventParticipantDetailUpdateRequestV1
): Promise<void> =>
  apiPost('/event/participant/updateEventParticipantDetail', data)

/**
 * POST .../event/participant/insertEventParticipantInvite — 참가자 초대
 * @param data - 요청 데이터
 * @returns 참가자 초대 응답 (구성원번호, 초대번호)
 */
export const insertEventParticipantInvite = (
  data: EventParticipantInviteRequestV1
): Promise<EventParticipantInviteResponseV1> =>
  apiPost('/event/participant/insertEventParticipantInvite', data)

/**
 * POST .../event/participant/cancelInvite — 초대 철회
 * @param data - 요청 데이터
 * @returns 초대 철회 응답 (철회 건수, 건너뛴 목록)
 */
export const cancelInvite = (
  data: EventParticipantInviteCancelRequestV1
): Promise<EventParticipantInviteCancelResponseV1> =>
  apiPost('/event/participant/cancelInvite', data)

// ─── 미가입자 타입 ────────────────────────────────────────────────────────────

/**
 * 미가입자 목록 `searchList` 항목
 * — NICKNAME / USER_CODE / MOBILE_NO / EMAIL 지원 (getEventParticipantList 대비 USER_CODE 추가)
 */
export interface EventUnsignedParticipantSearchListItemV1 {
  searchKey: 'NICKNAME' | 'USER_CODE' | 'MOBILE_NO' | 'EMAIL'
  searchValue: string
  searchType?: 'E' | 'L'
}

/** 미가입자 목록 조회 요청 — 서버 EventUnsignedParticipantSearchRequestV1 (codegen Pick + 배열 리터럴·searchList 보강) */
export type EventUnsignedParticipantSearchRequestV1 = Pick<
  components['schemas']['EventUnsignedParticipantSearchRequestV1'],
  | 'eventCode'
  | 'orgnzNoList'
  | 'officePositionList'
  | 'officeDutyList'
  | 'pageNum'
  | 'pageSize'
  | 'pageStart'
> & {
  /** 참가 상태 다중 필터 — W(대기) / P(참가) / NP(불참) */
  participationStatusList?: ParticipationStatusCode[]
  /** 행사 권한 다중 필터 — O(운영자) / P(참가자) */
  eventRoleList?: EventRole[]
  /**
   * PII 통합검색 — searchKey: NICKNAME / USER_CODE / MOBILE_NO / EMAIL
   * SearchListNormalizer.forParticipant 적용 (PII hash·last4)
   */
  searchList?: EventUnsignedParticipantSearchListItemV1[]
}

/**
 * 미가입자 목록 항목 (서버 EventUnsignedParticipantListDtoV1)
 * — 회원가입 미완료(앱 미가입 P / 초대만료 E) 구성원. PII 마스킹 적용.
 */
export interface EventUnsignedParticipantListDtoV1 {
  userCode: string
  /** 참가자명(별명) — 마스킹 */
  nickname: string
  /** 참가 상태 (W: 대기 / P: 참가 / NP: 불참) */
  participationStatus: ParticipationStatusCode
  /** 행사 권한 (O: 운영자 / P: 참가자) */
  eventRole: EventRole
  orgnzName: string
  /** 사용자 권한 — 공통코드 ROLE codeId (O/R/A/U/P) */
  userRole?: UserRoleCode
  officePosition: string
  officeDuty: string
  /** 이메일 — 마스킹 */
  email: string
  /** 휴대전화번호 — 마스킹 */
  mobileNo: string
  /** 초대일 (YYYYMMDD) */
  inviteDate: string
  /** 초대마감일 (YYYYMMDD) */
  inviteDeadlineDate: string
  userClientNo: number
}

// ─── 파일 API 함수 ────────────────────────────────────────────────────────────

/**
 * POST .../event/participant/getEventUnsignedParticipantList — 미가입자 목록 조회
 * 회원가입 미완료(앱 미가입 P / 초대만료 E) 구성원 페이지 목록.
 * PII 마스킹: nickname / email / mobileNo
 */
export const getEventUnsignedParticipantList = (
  data: EventUnsignedParticipantSearchRequestV1,
): Promise<PageResponse<EventUnsignedParticipantListDtoV1>> =>
  apiPost('/event/participant/getEventUnsignedParticipantList', data)

/**
 * POST .../event/participant/file/downloadExcelEventUnsignedParticipantList — 미가입자 목록 엑셀 다운로드
 * getEventUnsignedParticipantList 와 동일 필터·searchList 규약.
 */
export const downloadExcelEventUnsignedParticipantList = (
  data: Omit<EventUnsignedParticipantSearchRequestV1, 'pageNum' | 'pageSize'>,
): Promise<Blob> =>
  apiPostBlob('/event/participant/file/downloadExcelEventUnsignedParticipantList', data)

/**
 * POST .../event/participant/file/downloadExcelEventParticipantList — 참가자 목록 엑셀 다운로드
 * @param data - 요청 데이터 (페이징 제외)
 * @returns Blob (엑셀 파일)
 */
export const downloadExcelEventParticipantList = (
  data: Omit<EventParticipantSearchRequestV1, 'pageNum' | 'pageSize'>
): Promise<Blob> =>
  apiPostBlob('/event/participant/file/downloadExcelEventParticipantList', data)

/**
 * POST .../event/participant/file/downloadExcelEventParticipantInviteTemplate — 초대 양식 다운로드 (Gateway `EventParticipantInviteTemplateRequestV1`)
 * @param eventCode - 행사코드
 * @returns Blob (엑셀 양식 파일)
 */
export const downloadExcelEventParticipantInviteTemplate = (eventCode: string): Promise<Blob> =>
  apiPostBlob('/event/participant/file/downloadExcelEventParticipantInviteTemplate', { eventCode })

/**
 * POST .../event/participant/file/uploadExcelEventParticipantInvite — 초대 엑셀 업로드 (multipart, 응답: `ExcelUploadResponse`)
 *
 * 운영자/참가자 초대 흐름 통합 — 행사 권한(`eventRole`)은 엑셀 행 단위 컬럼으로 입력하므로 요청 파라미터에서 제거됨.
 *
 * @param file - 업로드할 파일
 * @param eventCode - 행사코드
 * @param inviteDeadlineDate - 초대마감일 (YYYYMMDD)
 * @returns 엑셀 업로드 결과 응답
 */
export const uploadExcelEventParticipantInvite = (
  file: File,
  eventCode: string,
  inviteDeadlineDate: string,
): Promise<ExcelUploadResponseV1> =>
  apiPostFormData<ExcelUploadResponseV1>(
    '/event/participant/file/uploadExcelEventParticipantInvite',
    file,
    { eventCode, inviteDeadlineDate }
  )

/**
 * POST .../event/participant/file/uploadExcelEventParticipantInfo — 참가자 정보 엑셀 업로드 (multipart, 응답: `ExcelUploadResponse`)
 * @param file - 업로드할 파일
 * @param eventCode - 행사코드
 * @returns 엑셀 업로드 결과 응답
 */
export const uploadExcelEventParticipantInfo = (
  file: File,
  eventCode: string
): Promise<ExcelUploadResponseV1> =>
  apiPostFormData<ExcelUploadResponseV1>(
    '/event/participant/file/uploadExcelEventParticipantInfo', file, { eventCode }
  )

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 null·리터럴) 유지 + 키 존재만 서버 스키마로 검증.

export type EventParticipantOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EventParticipantTabCountV1, components['schemas']['EventParticipantTabCountV1']>>,
  ExpectTrue<KeysMatchServer<EventParticipantDashboardResponseV1, components['schemas']['EventParticipantDashboardResponseV1']>>,
  ExpectTrue<KeysMatchServer<UniformOptionDtoV1, components['schemas']['UniformOptionDtoV1']>>,
  ExpectTrue<KeysMatchServer<UniformOptionResponseDtoV1, components['schemas']['UniformOptionDtoV1']>>,
  ExpectTrue<KeysMatchServer<UniformConflictDtoV1, components['schemas']['UniformConflictDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventUniformSettingCreateResponseV1, components['schemas']['EventUniformSettingCreateResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventUniformSettingResponseV1, components['schemas']['EventUniformSettingResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventParticipantSearchListItemV1, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventUnsignedParticipantSearchListItemV1, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventParticipantListDtoV1, components['schemas']['EventParticipantListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventParticipantDetailResponseV1, components['schemas']['EventParticipantDetailResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventParticipantInviteResponseV1, components['schemas']['EventParticipantInviteResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventParticipantInviteCancelResponseV1, components['schemas']['EventParticipantInviteCancelResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventUnsignedParticipantListDtoV1, components['schemas']['EventUnsignedParticipantListDtoV1']>>,
]
