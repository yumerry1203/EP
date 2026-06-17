import type { components } from '../generated/openapi'
import { apiPost, apiPostBlob, apiPostFormData } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'
import type { ExcelUploadResponseV1 } from './event-participant'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 객실 배정 상태 (N: 미배정, T: 임시, C: 확정) */
export type RoomAssignmentStatus = 'N' | 'T' | 'C'

/** 숙박 일자별 객실 현황 (서버 EventRoomStayListDtoV1) */
export interface EventRoomStayListDtoV1 {
  eventRoomStayNo: number
  /** 숙박 일자 (yyyyMMdd) */
  stayDate: string
  roomCount: number
  assignedCount: number
}

/**
 * 공통코드 GENDER의 codeId (서버 `CommonCodeDto.codeId`와 동일 체계).
 * 회원·참가자 응답은 보통 M/F만 오고, 객실 목록(`getEventRoomList`)은 X·N까지 포함될 수 있음.
 * - M 남성, F 여성, X 혼합(무관), N 미배정(미정)
 */
export type EventRoomListGenderCode = 'M' | 'F' | 'X' | 'N'

/** 개별 객실 정보 (서버 EventRoomListDtoV1) */
export interface EventRoomListDtoV1 {
  eventRoomNo: number
  roomName: string
  roomType: string
  roomNumber: string
  roomCapacityCount: number
  assignedCount: number
  remainingCount: number
  /** 객실 파생성별 (공통코드 GENDER codeId): N=미배정, M=남성, F=여성, X=혼합 */
  gender: EventRoomListGenderCode | string
}

/** 객실 배정 참가자 목록 항목 (서버 EventRoomAssignmentListDtoV1) */
export interface EventRoomAssignmentListDtoV1 {
  userClientNo: number
  userCode: string
  /** 참가자명(마스킹 별명 등) — `getEventRoomAssignmentList` 응답 필드명 */
  nickname?: string | null
  gender?: string | null
  eventRole: string
  departmentName?: string | null
  officePosition?: string | null
  officeDuty?: string | null
  roomName?: string | null
  roomInfo?: string | null
  assignmentStatus: RoomAssignmentStatus
}

/** 객실 대시보드 응답 (서버 EventRoomDashboardResponseV1) */
export interface EventRoomDashboardResponseV1 {
  totalRoomCount: number
  fullRoomCount: number
  remainingRoomCount: number
  totalParticipantCount: number
  unassignedCount: number
  tempAssignedCount: number
  confirmedAssignedCount: number
}

// ─── 요청 타입 ────────────────────────────────────────────────────────────────

/** 숙박 일자별 현황 조회 요청 — 서버 EventRoomStayListRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventRoomStayListRequestV1 = Pick<
  components['schemas']['EventRoomStayListRequestV1'],
  'eventCode'
>

/**
 * 객실 목록 검색 항목 (BaseVO.searchList 단일 입력 — 2026-05 서버 통일)
 * - 화이트리스트: ROOM_NUMBER, ROOM_TYPE (서버 SearchListNormalizer)
 * - searchType: 'L' = LIKE(contains), 'E' or undefined = 정확일치
 */
export interface EventRoomListSearchDto {
  searchKey: 'ROOM_NUMBER' | 'ROOM_TYPE'
  searchValue: string
  searchType?: 'L' | 'E'
}

/** 객실 목록 조회 요청 — 서버 EventRoomListRequestV1 (codegen Pick + searchList 보강) */
export type EventRoomListRequestV1 = Pick<
  components['schemas']['EventRoomListRequestV1'],
  'eventRoomStayNo' | 'availableOnly' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합 */
  searchList?: EventRoomListSearchDto[]
}

/**
 * 객실 배정 목록 검색 항목 (BaseVO.searchList 단일 입력 — 2026-05 서버 통일)
 * - 화이트리스트: NICKNAME, USER_CODE, ROOM_NUMBER, ROOM_NAME
 * - NICKNAME: hash equals (PII), 나머지는 'L'/'E' 선택
 */
export interface EventRoomAssignmentSearchDto {
  searchKey: 'NICKNAME' | 'USER_CODE' | 'ROOM_NUMBER' | 'ROOM_NAME'
  searchValue: string
  searchType?: 'L' | 'E'
}

/**
 * 객실 배정 목록 조회 요청 — 서버 EventRoomAssignmentListRequestV1 (codegen Pick + 리터럴·배열·searchList 보강).
 * eventRoomNo 미지정 시 행사·숙박일 기준 전체 조회.
 */
export type EventRoomAssignmentListRequestV1 = Pick<
  components['schemas']['EventRoomAssignmentListRequestV1'],
  | 'eventCode'
  | 'stayDate'
  | 'eventRoomNo'
  | 'assignmentStatus'
  | 'gender'
  | 'eventRole'
  | 'orgnzNo'
  | 'officePosition'
  | 'officeDuty'
  | 'pageNum'
  | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합 */
  searchList?: EventRoomAssignmentSearchDto[]
  /** 배정 상태 단일 필터 — BE 정책상 다중(`assignmentStatusList`)과 병존 */
  assignmentStatus?: RoomAssignmentStatus
  /** 배정 상태 다중 필터 — 배열 원소 간 OR 결합. 비어있으면 미적용 */
  assignmentStatusList?: RoomAssignmentStatus[]
}

/** 객실 대시보드 조회 요청 — 서버 EventRoomDashboardRequestV1 (codegen Pick — 전 필드 스칼라. stayDate: yyyyMMdd) */
export type EventRoomDashboardRequestV1 = Pick<
  components['schemas']['EventRoomDashboardRequestV1'],
  'eventCode' | 'stayDate'
>

/** 객실 초기화 시 등록할 개별 객실 항목 (서버 EventRoomItemV1) */
export interface EventRoomItemV1 {
  roomName?: string
  roomType?: string
  roomNumber?: string
  roomCapacityCount?: number
  sortOrder?: number
}

/**
 * 객실 초기화 요청 (단일 숙박일) — 서버 EventRoomInitRequestV1 (codegen Pick + 중첩 DTO 보강).
 * roomList를 전달하면 기존 객실·배정 cascade 삭제 후 목록대로 재생성.
 * 빈 배열 전달 시 전체 삭제(재등록 준비).
 */
export type EventRoomInitRequestV1 = Pick<
  components['schemas']['EventRoomInitRequestV1'],
  'eventRoomStayNo'
> & {
  /** 등록할 객실 목록 — FE 중첩 DTO */
  roomList: EventRoomItemV1[]
}

/**
 * 객실 일괄 초기화 요청 (전체 숙박일) — 서버 EventRoomInitBulkRequestV1 (codegen Pick + 중첩 DTO 보강).
 * 행사 내 모든 stay에 동일 구성 일괄 적용.
 */
export type EventRoomInitBulkRequestV1 = Pick<
  components['schemas']['EventRoomInitBulkRequestV1'],
  'eventCode'
> & {
  /**
   * 지정 시 해당 stay의 객실 구성을 복사.
   * 서버 OpenAPI 스키마는 필수로 선언돼 있으나 FE는 미지정(roomList 직접 구성) 시나리오 지원
   * — 필수성 서버 스펙 갭(백엔드 확인 대상). 스키마 정리 시 Pick 으로 이관.
   */
  sourceEventRoomStayNo?: number
  /** 적용할 객실 목록 — FE 중첩 DTO */
  roomList: EventRoomItemV1[]
}

/** 객실 복사 요청 — 서버 EventRoomCopyRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventRoomCopyRequestV1 = Pick<
  components['schemas']['EventRoomCopyRequestV1'],
  'sourceEventRoomStayNo' | 'targetEventRoomStayNo'
>

/**
 * 객실 다건 삭제 요청 — 서버 EventRoomDeleteBulkRequestV1 (codegen Pick — deleteBulkEventRoom).
 * eventRoomNoList에 1건만 넣어도 단건 삭제로 동작한다.
 */
export type EventRoomDeleteBulkRequestV1 = Pick<
  components['schemas']['EventRoomDeleteBulkRequestV1'],
  'eventRoomStayNo' | 'eventRoomNoList' | 'reasonText'
>

/**
 * 엑셀 업로드 요청 (multipart 추가 필드) — 서버 EventRoomUploadRequestV1 (codegen Pick.
 * 서버 스키마의 file 은 apiPostFormData 가 별도 전달).
 * applyToAllStays: 모든 숙박일에 동일 객실정보 적용 (Y/N). 생략·N = 현재 숙박일만.
 */
export type EventRoomUploadRequestV1 = Pick<
  components['schemas']['EventRoomUploadRequestV1'],
  'eventRoomStayNo' | 'applyToAllStays'
>

/** 객실 엑셀 업로드 응답 — OpenAPI `UploadPayloadResponse` (`ExcelUploadResponseV1` 재사용) */
export type EventRoomExcelUploadResponseV1 = ExcelUploadResponseV1

/** 자동 배정 요청 (자연키 1-key: eventRoomStayNo 만) — 서버 EventRoomAutoAssignRequestV1 (codegen Pick) */
export type EventRoomAutoAssignRequestV1 = Pick<
  components['schemas']['EventRoomAutoAssignRequestV1'],
  'eventRoomStayNo'
>

/** 수동 배정 요청 (자연키: eventRoomStayNo + eventRoomNo) — 서버 EventRoomAssignRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventRoomAssignRequestV1 = Pick<
  components['schemas']['EventRoomAssignRequestV1'],
  'eventRoomStayNo' | 'eventRoomNo' | 'userClientNoList' | 'forceAssign' | 'reasonText'
>

/** 배정 확정 요청 — 서버 EventRoomConfirmRequestV1 (codegen Pick — updateConfirmEventRoomAssignment) */
export type EventRoomConfirmRequestV1 = Pick<
  components['schemas']['EventRoomConfirmRequestV1'],
  'eventRoomStayNo'
>

/**
 * 배정 취소 요청 — 서버 EventRoomCancelAssignRequestV1 (codegen Pick — deleteEventRoomAssignment).
 * userClientNoList에 해제할 회원 번호 목록을 전달한다.
 */
export type EventRoomCancelAssignRequestV1 = Pick<
  components['schemas']['EventRoomCancelAssignRequestV1'],
  'eventRoomStayNo' | 'userClientNoList' | 'reasonText'
>

/**
 * 배정 일괄 취소 요청 (deleteBulkEventRoomAssignment) — stay 단위 전체 배정 해제. 자동 배정 재실행 시나리오용.
 * OpenAPI 는 이 엔드포인트 requestBody 를 `EventRoomConfirmRequestV1` 로 노출(전용 스키마 미생성 — 서버 스펙 갭).
 * reasonText: 관리자 편집 사유 (500자 이내, 생략 시 default '추가인원대응').
 */
export type EventRoomBulkCancelAssignRequestV1 = Pick<
  components['schemas']['EventRoomConfirmRequestV1'],
  'eventRoomStayNo' | 'reasonText'
>

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../event/room/getEventRoomStayList — 숙박 일자별 객실 현황 조회
 * @param data - 요청 데이터
 * @returns 숙박 일자별 객실 현황 목록
 */
export const getEventRoomStayList = (data: EventRoomStayListRequestV1): Promise<EventRoomStayListDtoV1[]> =>
  apiPost('/event/room/getEventRoomStayList', data)

/**
 * POST .../event/room/getEventRoomList — 객실 목록 조회 (페이징)
 * @param data - 요청 데이터
 * @returns 객실 목록 페이지 응답
 */
export const getEventRoomList = (data: EventRoomListRequestV1): Promise<PageResponse<EventRoomListDtoV1>> =>
  apiPost('/event/room/getEventRoomList', data)

/**
 * POST .../event/room/getEventRoomAssignmentList — 객실 배정 참가자 목록 조회 (페이징)
 * @param data - 요청 데이터
 * @returns 객실 배정 참가자 목록 페이지 응답
 */
export const getEventRoomAssignmentList = (data: EventRoomAssignmentListRequestV1): Promise<PageResponse<EventRoomAssignmentListDtoV1>> =>
  apiPost('/event/room/getEventRoomAssignmentList', data)

/**
 * POST .../event/room/getEventRoomDashboard — 객실 현황 대시보드 조회
 * @param data - 요청 데이터
 * @returns 객실 현황 대시보드 응답
 */
export const getEventRoomDashboard = (data: EventRoomDashboardRequestV1): Promise<EventRoomDashboardResponseV1> =>
  apiPost('/event/room/getEventRoomDashboard', data)

/**
 * POST .../event/room/insertInitEventRoom — 단일 숙박일 객실 초기화
 * @param data - 요청 데이터
 * @returns void
 */
export const insertInitEventRoom = (data: EventRoomInitRequestV1): Promise<void> =>
  apiPost('/event/room/insertInitEventRoom', data)

/**
 * POST .../event/room/insertInitBulkEventRoom — 전체 숙박일 객실 일괄 초기화
 * @param data - 요청 데이터
 * @returns void
 */
export const insertInitBulkEventRoom = (data: EventRoomInitBulkRequestV1): Promise<void> =>
  apiPost('/event/room/insertInitBulkEventRoom', data)

/**
 * POST .../event/room/copyEventRoom — 객실 복사
 * @param data - 요청 데이터
 * @returns void
 */
export const copyEventRoom = (data: EventRoomCopyRequestV1): Promise<void> =>
  apiPost('/event/room/copyEventRoom', data)

/**
 * POST .../event/room/deleteBulkEventRoom — 객실 다건 삭제 (배정 cascade 제거)
 * @param data - 요청 데이터
 * @returns void
 */
export const deleteBulkEventRoom = (data: EventRoomDeleteBulkRequestV1): Promise<void> =>
  apiPost('/event/room/deleteBulkEventRoom', data)

/**
 * POST .../event/room/uploadExcelEventRoom — 객실 엑셀 업로드 (multipart, 응답: OpenAPI `ExcelUploadResponse`)
 * @param file - 업로드할 파일
 * @param eventRoomStayNo - 숙박일 번호
 * @returns 엑셀 업로드 결과 응답
 */
export const uploadExcelEventRoom = (
  file: File,
  data: EventRoomUploadRequestV1
): Promise<ExcelUploadResponseV1> => {
  const body: Record<string, unknown> = { eventRoomStayNo: data.eventRoomStayNo }
  if (data.applyToAllStays != null) body.applyToAllStays = data.applyToAllStays
  return apiPostFormData<ExcelUploadResponseV1>('/event/room/uploadExcelEventRoom', file, body)
}

/**
 * POST .../event/room/downloadExcelEventRoomTemplate — 객실 엑셀 서식 다운로드 (공통 BaseVO, 빈 객체)
 * @returns Blob (엑셀 서식 파일)
 */
export const downloadExcelEventRoomTemplate = (): Promise<Blob> =>
  apiPostBlob('/event/room/downloadExcelEventRoomTemplate', {})

/**
 * POST .../event/room/insertEventRoomAutoAssignment — 자동 배정
 * @param data - 요청 데이터
 * @returns void
 */
export const insertEventRoomAutoAssignment = (data: EventRoomAutoAssignRequestV1): Promise<void> =>
  apiPost('/event/room/insertEventRoomAutoAssignment', data)

/**
 * POST .../event/room/insertEventRoomAssignment — 수동 배정
 * @param data - 요청 데이터
 * @returns void
 */
export const insertEventRoomAssignment = (data: EventRoomAssignRequestV1): Promise<void> =>
  apiPost('/event/room/insertEventRoomAssignment', data)

/**
 * POST .../event/room/updateConfirmEventRoomAssignment — 배정 확정 (확정된 인원 수 반환)
 * @param data - 요청 데이터
 * @returns 확정된 인원 수
 */
export const updateConfirmEventRoomAssignment = (data: EventRoomConfirmRequestV1): Promise<number> =>
  apiPost('/event/room/updateConfirmEventRoomAssignment', data)

/**
 * POST .../event/room/deleteEventRoomAssignment — 배정 취소 (단일/복수)
 * @param data - 요청 데이터
 * @returns void
 */
export const deleteEventRoomAssignment = (data: EventRoomCancelAssignRequestV1): Promise<void> =>
  apiPost('/event/room/deleteEventRoomAssignment', data)

/**
 * POST .../event/room/deleteBulkEventRoomAssignment — 배정 일괄 취소
 * @param data - 요청 데이터
 * @returns void
 */
export const deleteBulkEventRoomAssignment = (data: EventRoomBulkCancelAssignRequestV1): Promise<void> =>
  apiPost('/event/room/deleteBulkEventRoomAssignment', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 null·리터럴) 유지 + 키 존재만 서버 스키마로 검증.

export type EventRoomOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EventRoomStayListDtoV1, components['schemas']['EventRoomStayListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventRoomListDtoV1, components['schemas']['EventRoomListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventRoomAssignmentListDtoV1, components['schemas']['EventRoomAssignmentListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventRoomDashboardResponseV1, components['schemas']['EventRoomDashboardResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventRoomListSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventRoomAssignmentSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventRoomItemV1, components['schemas']['EventRoomItemV1']>>,
]
