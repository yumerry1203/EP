import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'

// ─── 세트 (SET) 타입 ─────────────────────────────────────────────────────────

/**
 * 옵션일정 세트 등록 요청 — 서버 EventOptionScheduleSetCreateRequestV1 (codegen Pick + allTargetYn 리터럴 보강).
 * `startDatetime`·`endDatetime` YYYYMMDDHHmm(12자) · `registrationDeadlineDate` YYYYMMDD.
 * `targetUserCodeList`(max 1000): `allTargetYn='N'`(일부)이면 필수(최소 1명), `'Y'`(전체)이면 서버가 무시한다.
 */
export type EventOptionScheduleSetCreateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleSetCreateRequestV1'],
  | 'eventCode'
  | 'eventDate'
  | 'optionScheduleName'
  | 'allTargetYn'
  | 'startDatetime'
  | 'endDatetime'
  | 'registrationDeadlineDate'
  | 'guideMessage'
  | 'targetUserCodeList'
> & {
  /** 전체 대상 여부 (Y/N) */
  allTargetYn: 'Y' | 'N'
}

/** 옵션일정 세트 등록 응답 (서버 EventOptionScheduleSetCreateResponseV1) */
export interface EventOptionScheduleSetCreateResponseV1 {
  optionScheduleNo: number
}

/** 옵션일정 세트 조회 요청 — 서버 EventOptionScheduleSetGetRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleSetGetRequestV1 = Pick<
  components['schemas']['EventOptionScheduleSetGetRequestV1'],
  'optionScheduleNo'
>

/** 옵션일정 세트 조회 응답 (서버 EventOptionScheduleSetGetResponseV1) */
export interface EventOptionScheduleSetGetResponseV1 {
  optionScheduleNo: number
  optionScheduleCode: string
  eventNo: number
  eventCode: string
  eventDate: string
  optionScheduleName: string
  allTargetYn: 'Y' | 'N'
  startDatetime: string
  endDatetime: string
  registrationDeadlineDate: string
  guideMessage?: string
  shareYn: 'Y' | 'N'
  targetCount: number
  activeItemCount: number
  requiresAutoAssignConfigYn: 'Y' | 'N'
  /** 접수 대상자 userCode 목록 (allTargetYn='N' 시 등록된 목록, 'Y' 시 빈 배열 — 2026-06-02 추가) */
  targetUserCodeList?: string[]
}

/**
 * 옵션일정 세트 수정 요청 — 서버 EventOptionScheduleSetUpdateRequestV1 (codegen Pick + allTargetYn 리터럴 보강).
 * `targetUserCodeList`(max 1000, 2026-06-02 추가): `allTargetYn='N'` 이면 필수(최소 1명), `'Y'` 이면 서버가 무시한다.
 */
export type EventOptionScheduleSetUpdateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleSetUpdateRequestV1'],
  | 'optionScheduleNo'
  | 'eventDate'
  | 'optionScheduleName'
  | 'allTargetYn'
  | 'startDatetime'
  | 'endDatetime'
  | 'registrationDeadlineDate'
  | 'guideMessage'
  | 'targetUserCodeList'
> & {
  /** 전체/일부 대상 여부 — 수정 시 필수 (2026-06-02: 선택→필수 강화) */
  allTargetYn: 'Y' | 'N'
}

// ─── 아이템 (ITEM) 타입 ──────────────────────────────────────────────────────

/** 옵션일정 아이템 세부 일정 요청.
 *  - `optionScheduleDetailNo`: update 시 기존 detail PK. null/undefined 이면 신규 INSERT.
 *    서버가 PK 기반 3-way diff (있음→UPDATE, null→INSERT, existing-only→DELETE) 수행.
 *    insert 호출 시에는 이 필드를 포함하지 않는다.
 *  - 비이동 일정의 "장소"는 `departurePlaceName`(필수). 길 안내는 출발/도착 분리
 *    (`departurePlaceGuideText`·`arrivalPlaceGuideText`, 비이동은 departure 사용). */
export interface EventOptionScheduleItemDetailRequest {
  /** update 시 기존 detail PK — null/undefined 이면 신규 INSERT (server-docs A-08) */
  optionScheduleDetailNo?: number
  startDatetime: string
  endDatetime: string
  scheduleType: string
  departurePlaceGuideText?: string
  arrivalPlaceGuideText?: string
  departurePlaceName?: string
  departureLatitude?: number
  departureLongitude?: number
  arrivalPlaceName?: string
  arrivalLatitude?: number
  arrivalLongitude?: number
  operatorNoticeContent?: string
  allNoticeContent?: string
}

/** 옵션일정 아이템 등록 요청 — 서버 EventOptionScheduleItemCreateRequestV1 (codegen Pick + 중첩 detail DTO 보강) */
export type EventOptionScheduleItemCreateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleItemCreateRequestV1'],
  'optionScheduleNo' | 'itemName' | 'maxParticipantCount'
> & {
  /** 세부 일정 목록 — FE 중첩 DTO (서버 DetailRequest[]) */
  detailList: EventOptionScheduleItemDetailRequest[]
}

/** 옵션일정 아이템 등록 응답 (서버 EventOptionScheduleItemCreateResponseV1) */
export interface EventOptionScheduleItemCreateResponseV1 {
  optionScheduleItemNo: number
}

/** 옵션일정 아이템 조회 요청 — 서버 EventOptionScheduleItemGetRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleItemGetRequestV1 = Pick<
  components['schemas']['EventOptionScheduleItemGetRequestV1'],
  'optionScheduleItemNo'
>

/** 옵션일정 아이템 세부 일정 응답.
 *  비이동 일정의 "장소"는 `departurePlaceName`(필수). 길 안내는 출발/도착 분리
 *  (`departurePlaceGuideText`·`arrivalPlaceGuideText`, 비이동은 departure 사용). */
export interface EventOptionScheduleItemDetailResponse {
  optionScheduleDetailNo: number
  sortOrder: number
  startDatetime: string
  endDatetime: string
  scheduleType: string
  departurePlaceGuideText?: string
  arrivalPlaceGuideText?: string
  departurePlaceName?: string
  departureLatitude?: number
  departureLongitude?: number
  arrivalPlaceName?: string
  arrivalLatitude?: number
  arrivalLongitude?: number
  operatorNoticeContent?: string
  allNoticeContent?: string
}

/** 옵션일정 아이템 조회 응답 (서버 EventOptionScheduleItemGetResponseV1) */
export interface EventOptionScheduleItemGetResponseV1 {
  optionScheduleItemNo: number
  optionScheduleNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  maxParticipantCount: number
  currentParticipantCount: number
  autoAssignPriority?: number
  sortOrder: number
  cancelYn: 'Y' | 'N'
  cancelAt?: string | null
  detailList: EventOptionScheduleItemDetailResponse[]
}

/**
 * 옵션일정 아이템 수정 요청 — 서버 EventOptionScheduleItemUpdateRequestV1 (codegen Pick + 중첩 detail DTO 보강).
 * 자연키 1-key: `optionScheduleItemNo`. Controller permission anchor `#request.optionScheduleItemNo`
 * (`selectScopeByOptionScheduleItemNo`)로 권한 체크 — `optionScheduleNo`는 서버가 부모 set 조회 시 채움 (FE 송신 금지).
 */
export type EventOptionScheduleItemUpdateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleItemUpdateRequestV1'],
  'optionScheduleItemNo' | 'itemName' | 'maxParticipantCount'
> & {
  /** 세부 일정 목록 — FE 중첩 DTO (서버 DetailRequest[]) */
  detailList: EventOptionScheduleItemDetailRequest[]
}

// ─── 자동 배정 (AUTO-ASSIGN) 타입 ────────────────────────────────────────────

/** 자동 배정 순서 조회 요청 — 서버 EventOptionScheduleAutoAssignOrderRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleAutoAssignOrderRequestV1 = Pick<
  components['schemas']['EventOptionScheduleAutoAssignOrderRequestV1'],
  'optionScheduleNo'
>

/** 자동 배정 순서 항목 (서버 EventOptionScheduleAutoAssignOrderDtoV1) */
export interface EventOptionScheduleAutoAssignOrderDtoV1 {
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  currentParticipantCount: number
  maxParticipantCount: number
  autoAssignPriority: number
}

/**
 * 자동 배정 순서 수정 요청 — 서버 EventOptionScheduleAutoAssignOrderUpdateRequestV1 (codegen Pick — 전 필드 스칼라).
 * `orderedItemNoList`: 배정 우선순위 순서의 아이템 번호 목록.
 */
export type EventOptionScheduleAutoAssignOrderUpdateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleAutoAssignOrderUpdateRequestV1'],
  'optionScheduleNo' | 'orderedItemNoList'
>

// ─── 접수 대상 (TARGET) 타입 ─────────────────────────────────────────────────

/** 접수 대상 요약 조회 요청 — 서버 EventOptionScheduleTargetSummaryRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleTargetSummaryRequestV1 = Pick<
  components['schemas']['EventOptionScheduleTargetSummaryRequestV1'],
  'optionScheduleNo'
>

/** 접수 대상 요약 조회 응답 (서버 EventOptionScheduleTargetSummaryResponseV1) */
export interface EventOptionScheduleTargetSummaryResponseV1 {
  optionScheduleNo: number
  optionScheduleName: string
  eventDate: string
  targetScopeText: string
  eventParticipantCount: number
  targetCount: number
  shareYn: 'Y' | 'N'
  registrationDeadlineDate: string
}

/**
 * 옵션일정 접수 대상/참가자 검색 항목 (BaseVO.searchList 단일 입력 — 2026-05 서버 통일).
 * 화이트리스트: NICKNAME (참가자명 hash equals, PII).
 */
export interface EventOptionScheduleParticipantSearchDto {
  searchKey: 'NICKNAME'
  searchValue: string
  /** PII 키는 searchType 무시 (서버에서 hash equals 처리) */
  searchType?: 'L' | 'E'
}

/**
 * 접수 대상 후보 목록 요청 — 서버 EventOptionScheduleTargetCandidateRequestV1 (codegen Pick + searchList 보강).
 * `pageNum`·`pageSize` 0 = 전체 조회.
 */
export type EventOptionScheduleTargetCandidateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleTargetCandidateRequestV1'],
  'optionScheduleNo' | 'orgnzNoList' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합. NICKNAME 만 지원 (PII hash equals) */
  searchList?: EventOptionScheduleParticipantSearchDto[]
}

/** 접수 대상 후보 DTO (서버 EventOptionScheduleTargetCandidateDtoV1) */
export interface EventOptionScheduleTargetCandidateDtoV1 {
  userCode: string
  participantName: string
  orgnzName?: string
  officePosition?: string
  officeDuty?: string
  registeredYn: 'Y' | 'N'
  disabledYn: 'Y' | 'N'
  disabledReason?: string | null
}

/**
 * 접수 대상 등록 DTO (서버 EventOptionScheduleTargetRegisteredDtoV1).
 * OpenAPI상 별도 스키마지만 필드는 Candidate와 동일 — 서버가 분기하면 별도 정의로 전환.
 */
export type EventOptionScheduleTargetRegisteredDtoV1 = EventOptionScheduleTargetCandidateDtoV1

/**
 * 접수 대상 등록 목록 요청 — 서버 EventOptionScheduleTargetRegisteredRequestV1 (codegen Pick + searchList 보강).
 * `pageNum`·`pageSize` 0 = 전체 조회.
 */
export type EventOptionScheduleTargetRegisteredRequestV1 = Pick<
  components['schemas']['EventOptionScheduleTargetRegisteredRequestV1'],
  'optionScheduleNo' | 'orgnzNoList' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합. NICKNAME 만 지원 (PII hash equals) */
  searchList?: EventOptionScheduleParticipantSearchDto[]
}

// ─── 참가자 (PARTICIPANT) 타입 ────────────────────────────────────────────────

/** 참가자 요약 조회 요청 — 서버 EventOptionScheduleParticipantSummaryRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleParticipantSummaryRequestV1 = Pick<
  components['schemas']['EventOptionScheduleParticipantSummaryRequestV1'],
  'optionScheduleItemNo'
>

/** 참가자 요약 조회 응답 (서버 EventOptionScheduleParticipantSummaryResponseV1) */
export interface EventOptionScheduleParticipantSummaryResponseV1 {
  optionScheduleNo: number
  optionScheduleName: string
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  currentParticipantCount: number
  maxParticipantCount: number
  targetCount: number
}

/**
 * 참가자 후보/등록 목록 요청 — 서버 EventOptionScheduleParticipantCandidateRequestV1 기준 codegen Pick + searchList 보강.
 * Registered 요청 스키마(EventOptionScheduleParticipantRegisteredRequestV1)도 필드 동일 — 서버가 분기하면 별도 정의로 전환.
 * `pageNum`·`pageSize` 0 = 전체 조회.
 */
export type EventOptionScheduleParticipantListRequestV1 = Pick<
  components['schemas']['EventOptionScheduleParticipantCandidateRequestV1'],
  'optionScheduleItemNo' | 'orgnzNoList' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합. NICKNAME 만 지원 (PII hash equals) */
  searchList?: EventOptionScheduleParticipantSearchDto[]
}

/** 참가자 후보 DTO (서버 EventOptionScheduleParticipantCandidateDtoV1) */
export interface EventOptionScheduleParticipantCandidateDtoV1 {
  userClientNo: number
  userCode: string
  participantName: string
  orgnzName?: string
  officePosition?: string
  officeDuty?: string
  /** 다른 아이템에 이미 선택된 여부 */
  selectedInOtherItemYn: 'Y' | 'N'
  disabledYn: 'Y' | 'N'
  disabledReason?: string | null
}

/** 참가자 수정 요청 — 서버 EventOptionScheduleParticipantUpdateRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventOptionScheduleParticipantUpdateRequestV1 = Pick<
  components['schemas']['EventOptionScheduleParticipantUpdateRequestV1'],
  'optionScheduleNo' | 'optionScheduleItemNo' | 'participantUserCodeList' | 'reasonText'
>

// ─── SET API 함수 ─────────────────────────────────────────────────────────────

/**
 * POST .../event/option-schedule/insertEventOptionScheduleSet — 옵션일정 세트 등록
 * @param data - 요청 데이터
 * @returns 등록된 옵션일정 세트 번호
 */
export const insertEventOptionScheduleSet = (
  data: EventOptionScheduleSetCreateRequestV1
): Promise<EventOptionScheduleSetCreateResponseV1> =>
  apiPost('/event/option-schedule/insertEventOptionScheduleSet', data)

/**
 * POST .../event/option-schedule/getEventOptionScheduleSet — 옵션일정 세트 단건 조회
 * @param optionScheduleNo - 옵션일정 세트 번호
 * @returns 옵션일정 세트 상세 응답
 */
export const getEventOptionScheduleSet = (
  optionScheduleNo: number
): Promise<EventOptionScheduleSetGetResponseV1> =>
  apiPost('/event/option-schedule/getEventOptionScheduleSet', { optionScheduleNo })

/**
 * POST .../event/option-schedule/updateEventOptionScheduleSet — 옵션일정 세트 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventOptionScheduleSet = (
  data: EventOptionScheduleSetUpdateRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/updateEventOptionScheduleSet', data)

/**
 * 옵션일정 세트 삭제 요청 — 서버 EventOptionScheduleSetDeleteRequestV1 (codegen Pick).
 * `useDeleteSchedule` fat VO 패턴과 동일 — FE 는 기존 6필드만 전송 (`startDatetime`·`endDatetime` YYYYMMDDHHmm).
 * OAS 는 `allTargetYn` 도 required 로 표기하나 FE 미전송(기존 런타임 유지) — OAS↔FE 괴리, 서버 확인 시 Pick 에 추가.
 */
export type EventOptionScheduleSetDeleteRequestV1 = Pick<
  components['schemas']['EventOptionScheduleSetDeleteRequestV1'],
  | 'optionScheduleNo'
  | 'eventDate'
  | 'optionScheduleName'
  | 'registrationDeadlineDate'
  | 'startDatetime'
  | 'endDatetime'
>

/**
 * POST .../event/option-schedule/updateStateEventOptionScheduleSet — 옵션일정 세트 삭제 (soft-delete)
 * @param data - 삭제 요청
 * @returns void
 */
export const updateStateEventOptionScheduleSet = (
  data: EventOptionScheduleSetDeleteRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/updateStateEventOptionScheduleSet', data)

// ─── ITEM API 함수 ────────────────────────────────────────────────────────────

/**
 * POST .../event/option-schedule/item/insertEventOptionScheduleItem — 옵션일정 아이템 등록
 * @param data - 요청 데이터
 * @returns 등록된 옵션일정 아이템 번호
 */
export const insertEventOptionScheduleItem = (
  data: EventOptionScheduleItemCreateRequestV1
): Promise<EventOptionScheduleItemCreateResponseV1> =>
  apiPost('/event/option-schedule/item/insertEventOptionScheduleItem', data)

/**
 * POST .../event/option-schedule/item/getEventOptionScheduleItem — 옵션일정 아이템 조회
 * @param optionScheduleItemNo - 옵션일정 아이템 번호
 * @returns 옵션일정 아이템 상세 응답
 */
export const getEventOptionScheduleItem = (
  optionScheduleItemNo: number
): Promise<EventOptionScheduleItemGetResponseV1> =>
  apiPost('/event/option-schedule/item/getEventOptionScheduleItem', { optionScheduleItemNo })

/**
 * POST .../event/option-schedule/item/updateEventOptionScheduleItem — 옵션일정 아이템 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventOptionScheduleItem = (
  data: EventOptionScheduleItemUpdateRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/item/updateEventOptionScheduleItem', data)

/**
 * 옵션일정 아이템 삭제 요청 — 서버 EventOptionScheduleItemDeleteRequestV1 (codegen Pick).
 * OAS required 6종 — 권한 anchor는 `optionScheduleItemNo`.
 */
export type EventOptionScheduleItemDeleteRequestV1 = Pick<
  components['schemas']['EventOptionScheduleItemDeleteRequestV1'],
  | 'optionScheduleItemNo'
  | 'itemName'
  | 'maxParticipantCount'
  | 'sortOrder'
  | 'startDatetime'
  | 'endDatetime'
>

/** 옵션일정 아이템 취소 요청 (OpenAPI `EventOptionScheduleItemCancelRequestV1` — delete 와 동일 6필드) */
export type EventOptionScheduleItemCancelRequestV1 = EventOptionScheduleItemDeleteRequestV1

/**
 * POST .../event/option-schedule/item/updateStateEventOptionScheduleItem — 옵션일정 아이템 삭제 (공유 전)
 * @param data - 삭제 요청
 * @returns void
 */
export const updateStateEventOptionScheduleItem = (
  data: EventOptionScheduleItemDeleteRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/item/updateStateEventOptionScheduleItem', data)

/**
 * POST .../event/option-schedule/item/updateCancelEventOptionScheduleItem — 옵션일정 아이템 취소
 * @param data - 취소 요청 (OAS fat VO 6필드)
 * @returns void
 */
export const updateCancelEventOptionScheduleItem = (
  data: EventOptionScheduleItemCancelRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/item/updateCancelEventOptionScheduleItem', data)

// ─── AUTO-ASSIGN API 함수 ─────────────────────────────────────────────────────

/**
 * POST .../event/option-schedule/auto-assign/getEventOptionScheduleAutoAssignOrder — 자동 배정 순서 조회
 * @param optionScheduleNo - 옵션일정 세트 번호
 * @returns 자동 배정 순서 목록
 */
export const getEventOptionScheduleAutoAssignOrder = (
  optionScheduleNo: number
): Promise<EventOptionScheduleAutoAssignOrderDtoV1[]> =>
  apiPost('/event/option-schedule/auto-assign/getEventOptionScheduleAutoAssignOrder', { optionScheduleNo })

/**
 * POST .../event/option-schedule/auto-assign/updateEventOptionScheduleAutoAssignOrder — 자동 배정 순서 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventOptionScheduleAutoAssignOrder = (
  data: EventOptionScheduleAutoAssignOrderUpdateRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/auto-assign/updateEventOptionScheduleAutoAssignOrder', data)

// ─── TARGET API 함수 ─────────────────────────────────────────────────────────

/**
 * POST .../event/option-schedule/target/getEventOptionScheduleTargetSummary — 접수 대상 요약
 * @param optionScheduleNo - 옵션일정 세트 번호
 * @returns 접수 대상 요약 응답
 */
export const getEventOptionScheduleTargetSummary = (
  optionScheduleNo: number
): Promise<EventOptionScheduleTargetSummaryResponseV1> =>
  apiPost('/event/option-schedule/target/getEventOptionScheduleTargetSummary', { optionScheduleNo })

/**
 * POST .../event/option-schedule/target/getEventOptionScheduleTargetCandidateList — 접수 대상 후보 목록
 * @param data - 요청 데이터
 * @returns 접수 대상 후보 목록 페이지 응답
 */
export const getEventOptionScheduleTargetCandidateList = (
  data: EventOptionScheduleTargetCandidateRequestV1
): Promise<PageResponse<EventOptionScheduleTargetCandidateDtoV1>> =>
  apiPost('/event/option-schedule/target/getEventOptionScheduleTargetCandidateList', data)

/**
 * POST .../event/option-schedule/target/getEventOptionScheduleTargetRegisteredList — 접수 대상 등록 목록
 * @param data - 요청 데이터
 * @returns 접수 대상 등록 목록 페이지 응답
 */
export const getEventOptionScheduleTargetRegisteredList = (
  data: EventOptionScheduleTargetRegisteredRequestV1
): Promise<PageResponse<EventOptionScheduleTargetRegisteredDtoV1>> =>
  apiPost('/event/option-schedule/target/getEventOptionScheduleTargetRegisteredList', data)

// ─── TARGET FILE API 함수 ────────────────────────────────────────────────────
// 옵션일정 타깃 파일(template / upload / failure)은 schedule.ts 의
// `downloadExcelEventOptionScheduleParticipantTemplate` / `uploadExcelEventOptionScheduleTarget`
// + `@repo/api/common-file` 의 `downloadExcelUploadFailList` 로 통합 이전됨.
// 접수 대상 저장은 updateEventOptionScheduleSet 의 targetUserCodeList 로 통합됨 (2026-06-02 폐지).
// (server commit 3a5393b / 1a26375 — 권한 스코프가 eventCode → optionScheduleCode 로 변경)

// ─── PARTICIPANT API 함수 ─────────────────────────────────────────────────────

/**
 * POST .../event/option-schedule/participant/getEventOptionScheduleParticipantSummary — 참가자 요약
 * @param optionScheduleItemNo - 옵션일정 아이템 번호
 * @returns 참가자 요약 응답
 */
export const getEventOptionScheduleParticipantSummary = (
  optionScheduleItemNo: number
): Promise<EventOptionScheduleParticipantSummaryResponseV1> =>
  apiPost('/event/option-schedule/participant/getEventOptionScheduleParticipantSummary', { optionScheduleItemNo })

/**
 * POST .../event/option-schedule/participant/getEventOptionScheduleParticipantCandidateList — 참가자 후보 목록
 * @param data - 요청 데이터
 * @returns 참가자 후보 목록 페이지 응답
 */
export const getEventOptionScheduleParticipantCandidateList = (
  data: EventOptionScheduleParticipantListRequestV1
): Promise<PageResponse<EventOptionScheduleParticipantCandidateDtoV1>> =>
  apiPost('/event/option-schedule/participant/getEventOptionScheduleParticipantCandidateList', data)

/**
 * POST .../event/option-schedule/participant/getEventOptionScheduleParticipantRegisteredList — 참가자 등록 목록
 * @param data - 요청 데이터
 * @returns 참가자 등록 목록 페이지 응답
 */
export const getEventOptionScheduleParticipantRegisteredList = (
  data: EventOptionScheduleParticipantListRequestV1
): Promise<PageResponse<EventOptionScheduleParticipantCandidateDtoV1>> =>
  apiPost('/event/option-schedule/participant/getEventOptionScheduleParticipantRegisteredList', data)

/**
 * POST .../event/option-schedule/participant/updateEventOptionScheduleParticipant — 참가자 저장
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventOptionScheduleParticipant = (
  data: EventOptionScheduleParticipantUpdateRequestV1
): Promise<void> =>
  apiPost('/event/option-schedule/participant/updateEventOptionScheduleParticipant', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 리터럴·null) 유지 + 키 존재만 서버 스키마로 검증.
// 아이템 세부 detail 의 서버 스키마명은 DetailRequest / DetailResponse (Gateway 인라인 명명).
// EventOptionScheduleItemDetailRequest 의 departurePlaceName 은 OAS required 이나
// FE 폼은 trim 후 조건부 전송이라 optional interface 유지 — 키 가드만 적용.

export type EventOptionScheduleOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EventOptionScheduleItemDetailRequest, components['schemas']['DetailRequest']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleSetCreateResponseV1, components['schemas']['EventOptionScheduleSetCreateResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleSetGetResponseV1, components['schemas']['EventOptionScheduleSetGetResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleItemCreateResponseV1, components['schemas']['EventOptionScheduleItemCreateResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleItemDetailResponse, components['schemas']['DetailResponse']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleItemGetResponseV1, components['schemas']['EventOptionScheduleItemGetResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleAutoAssignOrderDtoV1, components['schemas']['EventOptionScheduleAutoAssignOrderDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleTargetSummaryResponseV1, components['schemas']['EventOptionScheduleTargetSummaryResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleParticipantSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleTargetCandidateDtoV1, components['schemas']['EventOptionScheduleTargetCandidateDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleTargetRegisteredDtoV1, components['schemas']['EventOptionScheduleTargetRegisteredDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleParticipantSummaryResponseV1, components['schemas']['EventOptionScheduleParticipantSummaryResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventOptionScheduleParticipantCandidateDtoV1, components['schemas']['EventOptionScheduleParticipantCandidateDtoV1']>>,
]
