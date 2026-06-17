import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { ParticipationStatusCode } from './event-participant'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 행사 진행상태 코드 — P(준비) / IP(진행) / C(완료) / X(취소) */
export type EventProgressStatusCode = 'P' | 'IP' | 'C' | 'X'

/** 운영자 연락처 (insert/update/get 상세) — docs-api StaffContact */
export interface StaffContact {
  contactName: string
  contactNumber: string
  messengerId?: string | null
}

/** 행사 목록 행 — API EventListDtoV1 / getEventList `data.list[]` */
export interface EventListDto {
  eventNo: number
  eventCode: string
  eventTitle: string
  progressStatus: EventProgressStatusCode
  startDate: string
  endDate: string
  eventLocation: string
  uniformCollectYn: 'Y' | 'N'
  /** 회사명 */
  clientName?: string
  /** 일정 존재 여부 */
  scheduleExistsYn?: 'Y' | 'N'
  /** 참가자 존재 여부 */
  participantExistsYn?: 'Y' | 'N'
  /** 일정 공유 여부 */
  scheduleShareYn?: 'Y' | 'N'
  /** 수정 가능 여부 */
  modifyAvailableYn?: 'Y' | 'N'
  /** 삭제 가능 여부 */
  deleteAvailableYn?: 'Y' | 'N'
  /** 취소 가능 여부 */
  cancelAvailableYn?: 'Y' | 'N'
  /** 일정 탭 네비게이션 가능 여부 */
  scheduleNavAvailableYn?: 'Y' | 'N'
  /** 참가자 탭 네비게이션 가능 여부 */
  participantNavAvailableYn?: 'Y' | 'N'
  /** 객실 자동배정 확정 대기 여부 (행사마감 관련) */
  roomAutoConfirmPendingYn?: 'Y' | 'N'
}

/** 목록·연동 UI용 — EventListDto alias */
export type EventListItem = EventListDto

/** 행사 마감 상태 플래그 DTO (getEventEditPreview 응답에 포함 — server EventEditPreviewResponseV1) */
export interface EventCloseFlagDtoV1 {
  eventClosedYn: 'Y' | 'N'
  attendanceEditableYn: 'Y' | 'N'
  optionEditableYn: 'Y' | 'N'
  uniformEditableYn: 'Y' | 'N'
  adminOverrideAvailableYn: 'Y' | 'N'
  /** 유효 초대마감일 (YYYYMMDD, 행사마감일 적용 시 변경될 수 있음) */
  effectiveInviteDeadlineDate?: string
  roomAutoConfirmPendingYn: 'Y' | 'N'
}

/** 행사 단건 상세 — docs-api EventDetailResponse / getEvent */
export interface EventDetailItem {
  /** 행사 주관 회사 PK (getEvent 응답). OWNER가 조직/회사 범위 API(targetClientNo) 스코핑에 사용 */
  clientNo?: number
  eventCode: string
  eventTitle: string
  progressStatus: EventProgressStatusCode
  startDate: string
  endDate: string
  eventDeadlineDate?: string
  eventLocation: string
  uniformCollectYn: 'Y' | 'N'
  placeLatitude: number
  placeLongitude: number
  placeId: string | null
  eventDescription: string | null
  staffContactList: StaffContact[]
  /**
   * 요청자 본인의 참가상태 (PARTICIPATION_STATUS: W 대기 / P 참가 / NP 불참 / L).
   * self 값 — 토큰 사용자 기준. (관리자 getEventParticipantDetail 대체)
   */
  participationStatus?: ParticipationStatusCode
}

/**
 * 통합 검색 항목 (server-docs §3 SearchDto, BaseVO 공통)
 * - `searchList` 의 각 항목으로 사용. **OR 결합** (서버 SQL: `WHERE (... OR ... OR ...)`).
 * - `CLIENT_NAME` 은 dataScope=GLOBAL 권한자만 활성.
 * - 서버 단 trim + 100자 truncate + LIKE 와일드카드(`\ % _`) 자동 escape (ESCAPE '\').
 */
export interface SearchDto {
  /** 검색 대상 컬럼 식별자 */
  searchKey: 'CLIENT_NAME' | 'EVENT_TITLE' | 'EVENT_CODE'
  /** 검색어 */
  searchValue: string
  /** 'L' = LIKE(contains), 그 외('E' / 미지정) = 정확일치 */
  searchType?: 'L' | 'E'
}

/**
 * 행사 목록 검색 요청 — 서버 EventSearchRequestV1 (codegen Pick + 배열 리터럴·searchList 보강).
 * `eventCode`(equals, 최대 8자)·`eventTitle`(like, 최대 30자) 단건 분기.
 * `ongoingOnly` true 시 준비중(P)/진행중(IP)만 — progressStatusList 동시 지정 시 AND 교집합.
 * `targetClientNo` 는 OWNER 권한자만 cross-client 행사 조회에 사용.
 */
export type EventSearchRequest = Pick<
  components['schemas']['EventSearchRequestV1'],
  | 'eventCode'
  | 'eventTitle'
  | 'progressStatusList'
  | 'ongoingOnly'
  | 'searchStartDate'
  | 'searchEndDate'
  | 'pageNum'
  | 'pageSize'
  | 'pageStart'
  | 'targetClientNo'
> & {
  /** 통합 검색 — 항목 OR 결합. CLIENT_NAME 은 dataScope=GLOBAL 한정 */
  searchList?: SearchDto[]
  /** 내 참가상태 목록 (W / P / NP / L — PARTICIPATION_STATUS 공통코드. 앱: 참가 중인 행사만 노출) */
  myParticipationStatusList?: ParticipationStatusCode[]
}

/**
 * 행사 목록 조회 응답 (PageList<EventListDtoV1>)
 */
export interface EventListResponse {
  totalCount: number
  list: EventListItem[]
  pageNum?: number
  pageSize?: number
}

/** 행사 단건 조회 요청 — 서버 EventDetailRequestV1 (codegen Pick — 전 필드 스칼라) */
export type GetEventDetailRequest = Pick<components['schemas']['EventDetailRequestV1'], 'eventCode'>

/**
 * 행사 등록 요청 — 서버 EventCreateRequestV1 (codegen Pick + 리터럴·중첩 DTO·clientNo null 보강).
 * `eventDeadlineDate` 행사 마감일 (YYYYMMDD, 서버 required).
 * `country`(Google Places country)·`areaLevel1`(행정구역 1단계) 각 max 100 — 값 없으면 미전송.
 */
export type InsertEventRequest = Pick<
  components['schemas']['EventCreateRequestV1'],
  | 'eventTitle'
  | 'startDate'
  | 'endDate'
  | 'eventDeadlineDate'
  | 'eventLocation'
  | 'uniformCollectYn'
  | 'placeLatitude'
  | 'placeLongitude'
  | 'country'
  | 'areaLevel1'
  | 'placeId'
  | 'eventDescription'
> & {
  /** 단체복 수집 여부 */
  uniformCollectYn: 'Y' | 'N'
  /** 행사 등록 대상 회사 PK. CLIENT scope 미지정 시 서버가 tokenClientNo 자동 사용. OWNER(GLOBAL)는 타 회사 명시 가능 (Option A). */
  clientNo?: number | null
  /** 운영자 연락처 목록 — FE 중첩 DTO */
  staffContactList: StaffContact[]
}

/** 행사 등록 응답 — docs-api EventCreateResponse */
export interface InsertEventResponse {
  eventNo: number
  eventCode: string
  eventTitle: string
  startDate: string
  endDate: string
  eventLocation: string
  uniformCollectYn: 'Y' | 'N'
  eventDeadlineDate?: string
}

/**
 * 행사 수정 요청 — 서버 EventUpdateRequestV1 (codegen Pick + 리터럴·중첩 DTO 보강).
 * `eventDeadlineDate` 행사 마감일 (YYYYMMDD, 서버 required).
 */
export type UpdateEventRequest = Pick<
  components['schemas']['EventUpdateRequestV1'],
  | 'eventCode'
  | 'eventTitle'
  | 'startDate'
  | 'endDate'
  | 'eventLocation'
  | 'uniformCollectYn'
  | 'placeLatitude'
  | 'placeLongitude'
  | 'placeId'
  | 'eventDescription'
  | 'eventDeadlineDate'
> & {
  /** 단체복 수집 여부 */
  uniformCollectYn: 'Y' | 'N'
  /** 운영자 연락처 목록 — FE 중첩 DTO */
  staffContactList: StaffContact[]
}

/** 행사 삭제(논리) 요청 — 서버 EventDeleteRequestV1 (codegen Pick — 전 필드 스칼라) */
export type UpdateStateEventRequest = Pick<components['schemas']['EventDeleteRequestV1'], 'eventCode'>

/** 행사 취소 요청 — 서버 EventCancelRequestV1 (codegen Pick — 전 필드 스칼라) */
export type UpdateCancelEventRequest = Pick<components['schemas']['EventCancelRequestV1'], 'eventCode'>

/**
 * 행사 수정 미리보기 요청 — 서버 EventEditPreviewRequestV1 (codegen Pick + 리터럴 보강).
 * `startDate`·`endDate`·`eventDeadlineDate` 는 변경 후 값 (YYYYMMDD, 전 필드 필수).
 */
export type EventEditPreviewRequest = Pick<
  components['schemas']['EventEditPreviewRequestV1'],
  'eventCode' | 'startDate' | 'endDate' | 'uniformCollectYn' | 'eventDeadlineDate'
> & {
  /** 변경 후 단체복 수집 여부 */
  uniformCollectYn: 'Y' | 'N'
}

/** 행사 수정 미리보기 응답 — docs-api EventEditPreviewResponse */
export interface EventEditPreviewResponse {
  /** 수정 가능 여부 */
  modifyAvailableYn: 'Y' | 'N'
  /** 일정 존재 여부 */
  scheduleExistsYn: 'Y' | 'N'
  /** 일정 건수 */
  scheduleCount: number
  /** 일정 공유 여부 */
  scheduleShareYn: 'Y' | 'N'
  /** 기간 변경 영향 일정 건수 */
  impactedScheduleCount: number
  /**
   * 기간 변경 처리 유형
   * OAS: `string` — server-docs (eventController.html) 는 해당 필드 미문서화(구버전)
   * 관찰된 값: `'NONE'`(변경 없음) / `'DELETE'`(일정 삭제) / `'CANCEL'`(일정 취소)
   */
  impactActionType: string
  /** 초대 이력 존재 여부 */
  inviteHistoryYn: 'Y' | 'N'
  /** 단체복 OFF 전환 허용 여부 */
  uniformOffAllowedYn: 'Y' | 'N'
  /** 사용자 확인 필요 여부 */
  userConfirmRequiredYn: 'Y' | 'N'
  /** 확인 팝업 제목 */
  confirmTitle: string | null
  /** 확인 팝업 메시지 */
  confirmMessage: string | null
  /** 거부 사유 메시지 */
  rejectReasonMessage: string | null
  /** 행사 마감 상태 플래그 */
  closeFlags?: EventCloseFlagDtoV1
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../event/getEventList — 행사 목록 조회
 * @param data - 행사 검색 조건 (기본값: 전체 조회)
 * @returns 행사 목록 페이지 응답
 */
export const getEventList = (data: EventSearchRequest = {}): Promise<EventListResponse> =>
  apiPost('/event/getEventList', data)

/**
 * POST .../event/getEvent — 행사 단건 조회
 * @param data - 행사 조회 요청 (eventCode)
 * @returns 행사 상세 정보
 */
export const getEvent = (data: GetEventDetailRequest): Promise<EventDetailItem> =>
  apiPost('/event/getEvent', data)

/**
 * POST .../event/insertEvent — 행사 등록
 * @param data - 행사 등록 요청 데이터
 * @returns 등록된 행사 정보
 */
export const insertEvent = (data: InsertEventRequest): Promise<InsertEventResponse> =>
  apiPost('/event/insertEvent', data)

/**
 * POST .../event/updateEvent — 행사 수정
 * @param data - 행사 수정 요청 데이터
 * @returns void
 */
export const updateEvent = (data: UpdateEventRequest): Promise<void> =>
  apiPost('/event/updateEvent', data)

/**
 * POST .../event/updateStateEvent — 행사 삭제 (논리 삭제)
 * @param eventCode - 행사코드
 * @returns void
 */
export const updateStateEvent = (eventCode: string): Promise<void> =>
  apiPost('/event/updateStateEvent', { eventCode })

/**
 * POST .../event/updateCancelEvent — 행사 취소
 * @param eventCode - 행사코드
 * @returns void
 */
export const updateCancelEvent = (eventCode: string): Promise<void> =>
  apiPost('/event/updateCancelEvent', { eventCode })

/**
 * POST .../event/getEventEditPreview — 행사 수정 미리보기 (기간·단체복 변경 영향 확인)
 * @param data - 미리보기 요청 데이터 (행사 PK, 변경 후 기간·단체복)
 * @returns 수정 영향 분석 결과
 */
export const getEventEditPreview = (
  data: EventEditPreviewRequest
): Promise<EventEditPreviewResponse> =>
  apiPost('/event/getEventEditPreview', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 null·리터럴) 유지 + 키 존재만 서버 스키마로 검증.
// StaffContact 는 요청(EventStaffContactDtoV1)·응답(EventStaffContactAdminDtoV1) 양쪽에 쓰여 둘 다 검증.

export type EventOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<StaffContact, components['schemas']['EventStaffContactDtoV1']>>,
  ExpectTrue<KeysMatchServer<StaffContact, components['schemas']['EventStaffContactAdminDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventListDto, components['schemas']['EventListDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventCloseFlagDtoV1, components['schemas']['EventCloseFlagDtoV1']>>,
  // participationStatus 는 FE 선반영(getEvent self 참가상태) — 서버 EventDetailResponseV1 에 아직 없어 키검증에서 제외
  ExpectTrue<KeysMatchServer<Omit<EventDetailItem, 'participationStatus'>, components['schemas']['EventDetailResponseV1']>>,
  ExpectTrue<KeysMatchServer<SearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventListResponse, components['schemas']['PageListEventListDtoV1']>>,
  ExpectTrue<KeysMatchServer<InsertEventResponse, components['schemas']['EventCreateResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventEditPreviewResponse, components['schemas']['EventEditPreviewResponseV1']>>,
]
