import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'

// ─── 공통 타입 ────────────────────────────────────────────────────────────────

/** 교통수단 배정 상태 — 공통코드 TRANSPORT_ASSIGNMENT_STATUS codeId (BF=배정 전, IP=배정중, CP=배정완료) */
export type TransportAssignmentStatus = 'BF' | 'IP' | 'CP'

/** 교통수단 유형 — 공통코드 TRANSPORT_TYPE codeId. UI 라벨은 `useCodeList('TRANSPORT_TYPE')` 사용 */
export type TransportType = 'BUS' | 'AIR'

// ─── 일정 목록 타입 ───────────────────────────────────────────────────────────

/**
 * 교통수단 일정 목록 검색 항목 (BaseVO.searchList 단일 입력 — 2026-05 서버 통일)
 * - 화이트리스트: SCHEDULE_CODE, SCHEDULE_NAME (서버 SearchListNormalizer)
 * - searchType: 'L' = LIKE(contains), 'E' or undefined = 정확일치
 */
export interface EventTransportScheduleSearchDto {
  searchKey: 'SCHEDULE_CODE' | 'SCHEDULE_NAME'
  searchValue: string
  searchType?: 'L' | 'E'
}

/** 교통수단 일정 목록 조회 요청 — 서버 EventTransportScheduleListRequestV1 (codegen Pick + 보강) */
export type GetEventTransportScheduleListRequest = Pick<
  components['schemas']['EventTransportScheduleListRequestV1'],
  'eventCode' | 'startDate' | 'endDate'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합 */
  searchList?: EventTransportScheduleSearchDto[]
  /** 배정 상태 다중 필터 (배열 리터럴 — 서버 loose string[]) */
  assignmentStatusList?: TransportAssignmentStatus[]
}

/** 교통수단 일정 목록 항목 */
export interface EventTransportScheduleListItem {
  eventScheduleNo: number
  eventScheduleCode: string
  /** 일정분류 — 공통코드 SCHEDULE_TYPE codeId */
  scheduleType?: string
  scheduleName: string
  eventDate: string
  startDatetime: string
  endDatetime: string
  departurePlaceName?: string | null
  arrivalPlaceName?: string | null
  /** 일정 카테고리 (서버 분류값) */
  scheduleCategory?: string
  /** 일정 소스 유형 (서버 분류값) */
  scheduleSourceType?: string
  /** 전체 참가자 대상 여부 (Y/N) */
  allParticipantYn?: 'Y' | 'N'
  /** 참가 확정 인원 */
  participantConfirmedCount: number
  /** 참가 대상 인원 (일정 참가 대상자 총원) */
  participantTargetCount: number
  /** 현재 배정된 인원 */
  assignedCount: number
  /** 배정 대상 인원 (배정 분모) */
  assignTargetCount: number
  /** 배정 상태 — 공통코드 TRANSPORT_ASSIGNMENT_STATUS codeId (BF=배정 전, IP=배정중, CP=배정완료) */
  assignmentStatus: TransportAssignmentStatus
  /** 해당 일정에 등록된 교통수단 목록 (nested batch 조회) */
  transportList: EventTransportListItem[]
}

/** 교통수단 일정 목록 응답 */
export type GetEventTransportScheduleListResponse =
  PageResponse<EventTransportScheduleListItem>

// ─── 교통수단 목록 타입 ───────────────────────────────────────────────────────

export interface EventTransportListItem {
  eventTransportNo: number
  eventScheduleNo: number
  transportType: TransportType
  /** 항공사명 등 운송사 이름. BUS는 미입력 가능 */
  transportProviderName: string | null
  transportIdentifier: string
  seatCapacityCount: number
  assignedCount: number
  /** 출발 N분 전 — UI 입력값과 동일 */
  boardingDeadlineMinutes: number
  /** 탑승 마감 시각 `HHMM` 4자리 — 서버 계산값 (표시용) */
  boardingDeadlineTime: string
  sortOrder: number
}

// ─── 교통수단 상세 타입 ───────────────────────────────────────────────────────

/** 교통수단 상세 조회 요청 — 서버 EventTransportDetailRequestV1 (codegen Pick) */
export type GetEventTransportRequest = Pick<
  components['schemas']['EventTransportDetailRequestV1'],
  'eventCode' | 'eventTransportNo'
>
// ─── 교통수단 등록/수정/삭제 타입 ────────────────────────────────────────────

/**
 * 교통수단 등록 요청 — 서버 EventTransportInsertRequestV1 (codegen Pick + transportType 리터럴 보강).
 * 서버 required 에 `eventTransportNo` 포함(BaseVO 상속 artifact)이나 OnCreate insert 는 PK 미존재 —
 * FE·E2E 는 미전송(런타임 200)이므로 Pick 에서 의도적으로 제외. update/delete 만 PK 사용.
 */
export type InsertEventTransportRequest = Pick<
  components['schemas']['EventTransportInsertRequestV1'],
  | 'eventCode'
  | 'eventScheduleNo'
  | 'transportType'
  | 'transportProviderName'
  | 'transportIdentifier'
  | 'seatCapacityCount'
  | 'boardingDeadlineMinutes'
> & { transportType: TransportType }

/**
 * 교통수단 수정 요청 — 서버 EventTransportUpdateRequestV1 (codegen Pick + transportType 리터럴 보강).
 * 자연키 1-key: eventTransportNo. eventCode는 서버가 eventTransportNo → schedule → event 경유로 채움
 * (FE 송신 금지 — 서버 Update 스키마에도 eventCode 없음).
 */
export type UpdateEventTransportRequest = Pick<
  components['schemas']['EventTransportUpdateRequestV1'],
  | 'eventTransportNo'
  | 'eventScheduleNo'
  | 'transportType'
  | 'transportProviderName'
  | 'transportIdentifier'
  | 'seatCapacityCount'
  | 'boardingDeadlineMinutes'
> & { transportType: TransportType }

/** 교통수단 일괄 삭제 요청 — 서버 EventTransportDeleteRequestV1 (codegen Pick) */
export type DeleteBulkEventTransportRequest = Pick<
  components['schemas']['EventTransportDeleteRequestV1'],
  'eventCode' | 'eventScheduleNo' | 'eventTransportNoList'
>

// ─── 배정 타입 ────────────────────────────────────────────────────────────────

/**
 * 교통수단 배정 목록 검색 항목 (BaseVO.searchList — server-docs §6.4)
 * - 화이트리스트: NICKNAME (PII hash equals 전용)
 * - searchType: 'E' 고정 (hash 비교이므로 LIKE 불가)
 */
export interface EventTransportAssignmentSearchDto {
  searchKey: 'NICKNAME'
  searchValue: string
  searchType: 'E'
}

/** 교통수단 배정 현황 조회 요청 — 서버 EventTransportAssignmentListRequestV1 (codegen Pick + searchList 보강) */
export type GetEventTransportAssignmentListRequest = Pick<
  components['schemas']['EventTransportAssignmentListRequestV1'],
  'eventCode' | 'eventScheduleNo' | 'eventTransportNo' | 'orgnzNo' | 'unassignedOnly'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합 */
  searchList?: EventTransportAssignmentSearchDto[]
}

/** 교통수단 배정 참가자 공통 필드 */
interface EventTransportMemberBase {
  userClientNo: number
  userCode: string
  /** 참가자 별명 (PII) */
  nickname: string
  orgnzName: string | null
  /** 직급 codeId */
  officePosition?: string | null
  /** 직책 codeId */
  officeDuty?: string | null
}

/** 배정 가능 참가자 (전체 목록) */
export interface EventTransportParticipantItem extends EventTransportMemberBase {
  /** 현재 배정된 교통수단 번호. null = 미배정 */
  assignedTransportNo: number | null
  /** 현재 배정된 교통수단 식별자. null = 미배정 */
  assignedTransportName: string | null
}

/** 특정 교통수단에 배정된 참가자 */
export type EventTransportAssignedItem = EventTransportMemberBase

export interface GetEventTransportAssignmentListResponse {
  participantList: EventTransportParticipantItem[]
  assignedList: EventTransportAssignedItem[]
  seatCapacityCount: number
}

/** 교통수단 배정 등록 요청 — 서버 EventTransportAssignmentInsertRequestV1 (codegen Pick) */
export type InsertEventTransportAssignmentRequest = Pick<
  components['schemas']['EventTransportAssignmentInsertRequestV1'],
  'eventCode' | 'eventScheduleNo' | 'eventTransportNo' | 'userClientNoList' | 'forceReassign'
>

/**
 * 교통수단 배정 해제 요청 — 서버 EventTransportAssignmentDeleteRequestV1 (codegen Pick).
 * 자연키 1-key: eventTransportNo + userClientNoList(1~200건).
 * eventCode/eventScheduleNo는 서버가 transport → schedule → event 경유로 채움 (FE 송신 금지).
 */
export type DeleteEventTransportAssignmentRequest = Pick<
  components['schemas']['EventTransportAssignmentDeleteRequestV1'],
  'eventTransportNo' | 'userClientNoList'
>

// ─── API 함수 ─────────────────────────────────────────────────────────────────

/**
 * POST .../event/transport/getEventTransportScheduleList — 교통수단 일정 목록 조회
 * @param data - 요청 데이터
 * @returns 교통수단 일정 목록 페이지 응답
 */
export const getEventTransportScheduleList = (
  data: GetEventTransportScheduleListRequest
): Promise<GetEventTransportScheduleListResponse> =>
  apiPost('/event/transport/getEventTransportScheduleList', data)

/**
 * POST .../event/transport/getEventTransport — 교통수단 상세 조회
 * @param data - 요청 데이터
 * @returns 교통수단 상세 정보
 */
export const getEventTransport = (data: GetEventTransportRequest): Promise<EventTransportListItem> =>
  apiPost('/event/transport/getEventTransport', data)

/**
 * POST .../event/transport/insertEventTransport — 교통수단 등록
 * @param data - 요청 데이터
 * @returns void
 */
export const insertEventTransport = (data: InsertEventTransportRequest): Promise<void> =>
  apiPost('/event/transport/insertEventTransport', data)

/**
 * POST .../event/transport/updateEventTransport — 교통수단 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventTransport = (data: UpdateEventTransportRequest): Promise<void> =>
  apiPost('/event/transport/updateEventTransport', data)

/**
 * POST .../event/transport/deleteBulkEventTransport — 교통수단 일괄 삭제
 * @param data - 요청 데이터
 * @returns void
 */
export const deleteBulkEventTransport = (data: DeleteBulkEventTransportRequest): Promise<void> =>
  apiPost('/event/transport/deleteBulkEventTransport', data)

/**
 * POST .../event/transport/getEventTransportAssignmentList — 교통수단 배정 현황 조회
 * @param data - 요청 데이터
 * @returns 교통수단 배정 현황 응답
 */
export const getEventTransportAssignmentList = (
  data: GetEventTransportAssignmentListRequest
): Promise<GetEventTransportAssignmentListResponse> =>
  apiPost('/event/transport/getEventTransportAssignmentList', data)

/**
 * POST .../event/transport/insertEventTransportAssignment — 교통수단 배정 등록
 * @param data - 요청 데이터
 * @returns void
 */
export const insertEventTransportAssignment = (data: InsertEventTransportAssignmentRequest): Promise<void> =>
  apiPost('/event/transport/insertEventTransportAssignment', data)

/**
 * POST .../event/transport/deleteEventTransportAssignment — 교통수단 배정 해제
 * @param data - 요청 데이터
 * @returns void
 */
export const deleteEventTransportAssignment = (data: DeleteEventTransportAssignmentRequest): Promise<void> =>
  apiPost('/event/transport/deleteEventTransportAssignment', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 null·리터럴) 유지 + 키 존재만 서버 스키마로 검증.

export type EventTransportOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EventTransportScheduleSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventTransportAssignmentSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventTransportScheduleListItem, components['schemas']['EventTransportScheduleListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventTransportListItem, components['schemas']['EventTransportListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventTransportParticipantItem, components['schemas']['EventTransportParticipantDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventTransportAssignedItem, components['schemas']['EventTransportAssignedDtoV1']>>,
  ExpectTrue<KeysMatchServer<GetEventTransportAssignmentListResponse, components['schemas']['EventTransportAssignmentPopupResponseV1']>>,
]

