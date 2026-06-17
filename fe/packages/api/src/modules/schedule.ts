import type { components } from '../generated/openapi'
import { apiPost, apiPostBlob, apiPostFormData } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'
import type { UploadFailRow, UploadPayloadResponse } from '../types/excel-upload'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 일정 대시보드 응답 (서버 EventScheduleDashboardResponseV1) */
export interface EventScheduleDashboardResponse {
  totalScheduleCount: number
  participantPendingCount: number
  participantCompletedCount: number
  cancelledAfterShareCount: number
  scheduleShareYn: string
  scheduleSharedAt?: string | null
}

/** getEventScheduleList 통합 목록 행 분류 — server-docs SCHEDULE_CLASSIFICATION */
export type EventScheduleClassification = 'NORMAL' | 'OPTION'

/**
 * 통합 목록 내 옵션(아이템) 행 (`EventScheduleUnifiedOptionItem`) — 서버 OptionItem / itemList 요소.
 * detailList 는 일반일정 DTO(EventScheduleListDtoV1) 재사용 (`@JsonInclude` 로 필드 유무 편차 있음).
 */
export interface EventScheduleUnifiedOptionItem {
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  participantCount: number
  maxParticipantCount: number
  cancelYn: string
  detailList?: EventScheduleListNestedDetail[]
}

/** 일반일정 목록 VO (일정 상세 줄 / 옵션 itemList.detailList 등에 재사용) */
export interface EventScheduleListNestedDetail {
  eventScheduleNo: number
  eventScheduleCode: string
  eventDate?: string
  startDatetime: string
  endDatetime: string
  scheduleType: string
  scheduleName?: string
  departurePlaceGuideText?: string | null
  arrivalPlaceGuideText?: string | null
  departurePlaceName?: string | null
  departureLatitude?: number | null
  departureLongitude?: number | null
  arrivalPlaceName?: string | null
  arrivalLatitude?: number | null
  arrivalLongitude?: number | null
  allParticipantYn?: string
  participantCount?: number
  cancelYn?: string
  operatorNoticeContent?: string | null
  allNoticeContent?: string | null
}

/**
 * getEventScheduleList 일자별 `scheduleList` 통합 행 (`EventScheduleUnifiedDtoV1`) — NORMAL + OPTION.
 * @see server-docs EventScheduleController — getEventScheduleList (JsonInclude 로 분류별 필드 제외)
 */
export interface EventScheduleUnifiedDtoV1 {
  scheduleClassification: EventScheduleClassification
  eventDate: string
  startDatetime: string
  endDatetime: string
  scheduleNo: number
  scheduleCode: string
  scheduleName: string
  allParticipantYn: string
  participantCount: number
  // ─── NORMAL ───
  scheduleType?: string | null
  departurePlaceName?: string | null
  departureLatitude?: number | null
  departureLongitude?: number | null
  arrivalPlaceName?: string | null
  arrivalLatitude?: number | null
  arrivalLongitude?: number | null
  departurePlaceGuideText?: string | null
  arrivalPlaceGuideText?: string | null
  cancelYn?: string | null
  operatorNoticeContent?: string | null
  allNoticeContent?: string | null
  /** 탑승 마감시각 HHMM 4자리. MV 이동 일정 + 토큰 사용자 배정 교통수단 한정. @JsonInclude(NON_NULL) */
  boardingDeadlineTime?: string | null
  /** getToday 전용 — MV 일정 + 본인 배정 시만 첨부 (서버 TodayAssignedTransportDtoV1). @JsonInclude(NON_NULL) */
  assignedTransport?: TodayAssignedTransport | null
  // ─── OPTION ───
  registrationDeadlineDate?: string
  targetDisplayText?: string
  activeItemCount?: number
  requiresTargetRegistrationYn?: string
  requiresAutoAssignConfigYn?: string
  requiresCapacityWarningYn?: string
  itemList?: EventScheduleUnifiedOptionItem[]
  applicationStatus?: string | null
  isElapsed?: boolean | null
}

/** 일일 목록 `scheduleList` 원소 — 레거시(항상 eventScheduleNo) 또는 통합 NORMAL/OPTION */
export type EventScheduleListRow = ScheduleListItem | EventScheduleUnifiedDtoV1

export const isEventScheduleUnifiedDto = (row: EventScheduleListRow): row is EventScheduleUnifiedDtoV1 =>
  'scheduleClassification' in row &&
  (row.scheduleClassification === 'NORMAL' || row.scheduleClassification === 'OPTION')

/** 레거시 `ScheduleListItem` 행만 `eventScheduleNo` 로 식별 (통합 응답과 혼선 방지) */
const hasLegacyScheduleListOnlyShape = (row: object): boolean =>
  'eventScheduleNo' in row && !('scheduleNo' in row)

/**
 * 통합 `scheduleList` 한 줄에서 `scheduleClassification`(NORMAL·OPTION)이 비어 있거나 표기만 다른 경우 보정한다.
 *
 * 게이트웨이 `@JsonInclude` 직렬화로 분류 필드가 누락되면 클라이언트가 레거시 `ScheduleListItem` 분기로 떨어져
 * 옵션일정 세트가 일반 일정 카드처럼 보일 수 있다. (`server-docs SCHEDULE_CLASSIFICATION` — OpenAPI 목록 스키마는 얕게만 기술됨)
 */
export const normalizeScheduleListRow = (row: EventScheduleListRow): EventScheduleListRow => {
  if (row === null || typeof row !== 'object') return row
  if (hasLegacyScheduleListOnlyShape(row)) return row

  const r = row as unknown as Record<string, unknown>

  const existing = r.scheduleClassification
  if (existing === 'NORMAL' || existing === 'OPTION') return row

  if (typeof existing === 'string') {
    const u = existing.trim().toUpperCase()
    if (u === 'NORMAL' || u === 'OPTION') {
      return { ...r, scheduleClassification: u } as EventScheduleListRow
    }
  }

  const scheduleNo = r.scheduleNo
  const scheduleCode = r.scheduleCode
  if (typeof scheduleNo !== 'number' || typeof scheduleCode !== 'string') {
    return row
  }

  const optionSignals =
    typeof r.registrationDeadlineDate === 'string' ||
    typeof r.requiresTargetRegistrationYn === 'string' ||
    typeof r.requiresAutoAssignConfigYn === 'string' ||
    typeof r.requiresCapacityWarningYn === 'string' ||
    typeof r.activeItemCount === 'number' ||
    (Array.isArray(r.itemList) &&
      r.itemList.some((it) => {
        if (typeof it !== 'object' || it === null) return false
        return typeof (it as { optionScheduleItemNo?: unknown }).optionScheduleItemNo === 'number'
      }))

  if (!optionSignals) return row

  return { ...r, scheduleClassification: 'OPTION' } as EventScheduleListRow
}

/** 레거시 `ScheduleListItem` 대체용 — 통합 NORMAL → 기존 삭제 등 mutation 필드 채우기 (호출부에서 분류 확인) */
export const unifiedNormalRowToScheduleListItem = (row: EventScheduleUnifiedDtoV1): ScheduleListItem => {
  return {
    eventScheduleNo: row.scheduleNo,
    eventScheduleCode: row.scheduleCode,
    eventDate: row.eventDate,
    startDatetime: row.startDatetime,
    endDatetime: row.endDatetime,
    scheduleType: row.scheduleType ?? '',
    scheduleName: row.scheduleName,
    departurePlaceGuideText: row.departurePlaceGuideText,
    arrivalPlaceGuideText: row.arrivalPlaceGuideText,
    departurePlaceName: row.departurePlaceName,
    departureLatitude: row.departureLatitude,
    departureLongitude: row.departureLongitude,
    arrivalPlaceName: row.arrivalPlaceName,
    arrivalLatitude: row.arrivalLatitude,
    arrivalLongitude: row.arrivalLongitude,
    allParticipantYn: row.allParticipantYn === 'N' ? 'N' : 'Y',
    participantCount: row.participantCount,
    cancelYn: row.cancelYn === 'Y' ? 'Y' : 'N',
    operatorNoticeContent: row.operatorNoticeContent,
    allNoticeContent: row.allNoticeContent,
  }
}

/** 통합 OPTION 한 줄을 옵션세트 요약 타입으로 변환(OptionScheduleHeader `sourceOptionSet` 등). 호출부에서 OPTION만 전달. */
export const unifiedOptionRowToOptionSetSummary = (row: EventScheduleUnifiedDtoV1): EventOptionScheduleSetListItem => {
  const yn = (v: string | undefined): 'Y' | 'N' => (v === 'Y' ? 'Y' : 'N')
  const rawItems = Array.isArray(row.itemList) ? row.itemList : []
  const itemList = rawItems.slice().sort((a, b) => a.optionScheduleItemNo - b.optionScheduleItemNo)
  return {
    optionScheduleNo: row.scheduleNo,
    optionScheduleCode: row.scheduleCode,
    optionScheduleName: row.scheduleName,
    eventDate: row.eventDate,
    startDatetime: row.startDatetime,
    endDatetime: row.endDatetime,
    allTargetYn: yn(row.allParticipantYn),
    registrationDeadlineDate: row.registrationDeadlineDate ?? '',
    targetRegisteredCount: row.participantCount,
    targetDisplayText: row.targetDisplayText ?? '',
    selectionCount: 0, // unified DTO 미포함 — 항상 0
    activeItemCount: row.activeItemCount ?? itemList.filter((it) => it.cancelYn !== 'Y').length,
    requiresTargetRegistrationYn: yn(row.requiresTargetRegistrationYn),
    requiresAutoAssignConfigYn: yn(row.requiresAutoAssignConfigYn),
    requiresCapacityWarningYn: yn(row.requiresCapacityWarningYn),
    applicationStatus: normalizeOptionApplicationStatus(row.applicationStatus),
    itemList: itemList.map((it, sortIdx) =>
      unifiedOptionItemToOptionSetItemRow(row.scheduleCode, it, sortIdx)
    ),
  }
}

/** detailList 줄 → 세트 타입 세부 행 매핑 (서버 DTO 차이 정규화) */
const unifiedDetailToOptionSetDetail = (
  d: EventScheduleListNestedDetail,
  fallbackSort: number
): EventOptionScheduleSetListItemDetail => {
  const so = fallbackSort + 1
  return {
    optionScheduleDetailNo: d.eventScheduleNo,
    eventScheduleNo: d.eventScheduleNo,
    eventScheduleCode: d.eventScheduleCode,
    sortOrder: so,
    startDatetime: d.startDatetime,
    endDatetime: d.endDatetime,
    scheduleType: d.scheduleType,
    departurePlaceGuideText: d.departurePlaceGuideText,
    arrivalPlaceGuideText: d.arrivalPlaceGuideText,
    departurePlaceName: d.departurePlaceName,
    departureLatitude: d.departureLatitude,
    departureLongitude: d.departureLongitude,
    arrivalPlaceName: d.arrivalPlaceName,
    arrivalLatitude: d.arrivalLatitude,
    arrivalLongitude: d.arrivalLongitude,
    operatorNoticeContent: d.operatorNoticeContent,
    allNoticeContent: d.allNoticeContent,
  }
}

/** 통합 목록 OPTION itemList 원소를 기존 `EventOptionScheduleSetListItemItem` 형으로 */
const unifiedOptionItemToOptionSetItemRow = (
  _scheduleCodePrefix: string,
  item: EventScheduleUnifiedOptionItem,
  sortOrder: number
): EventOptionScheduleSetListItemItem => {
  const details = (item.detailList ?? []).filter(Boolean)
  return {
    optionScheduleItemNo: item.optionScheduleItemNo,
    itemName: item.itemName,
    startDatetime: item.startDatetime,
    endDatetime: item.endDatetime,
    maxParticipantCount: item.maxParticipantCount,
    participantCount: item.participantCount,
    cancelYn: item.cancelYn === 'Y' ? 'Y' : 'N',
    sortOrder,
    detailList:
      details.length > 0
        ? details
            .slice()
            .map((d, i) =>
              unifiedDetailToOptionSetDetail(
                d,
                typeof (d as { sortOrder?: number }).sortOrder === 'number'
                  ? ((d as { sortOrder?: number }).sortOrder ?? 1) - 1
                  : i
              )
            )
        : [],
  }
}

/** 일정 항목 (일자별 목록 내, 서버 EventScheduleListDtoV1)
 *
 * 길 안내는 출발/도착 분리 (`departurePlaceGuideText`·`arrivalPlaceGuideText`). 비이동 일정의 "장소"는
 * `departurePlaceName`(필수)으로만 표현되며 길 안내는 `departurePlaceGuideText`를 쓴다.
 * `scheduleShareYn`은 행사 단위로 이관되어 Dashboard/Share 응답에서만 노출. */
export interface ScheduleListItem {
  eventScheduleNo: number
  eventScheduleCode: string
  eventDate: string
  /** 시작일시 `YYYYMMDDHHMM` (12자리, 일정 API 스펙 String(12)) */
  startDatetime: string
  /** 종료일시 `YYYYMMDDHHMM` (12자리) */
  endDatetime: string
  scheduleType: string
  scheduleName: string
  /** 길 안내 — 출발/도착 분리 (서버 departure/arrivalPlaceGuideText). 비이동 일정은 departure 사용 */
  departurePlaceGuideText?: string | null
  arrivalPlaceGuideText?: string | null
  /** 출발지 (모든 일정 필수). 비이동 일정에서는 이 필드가 "장소" 역할 */
  departurePlaceName?: string | null
  departureLatitude?: number | null
  departureLongitude?: number | null
  /** 도착지 (이동 MV 일정만) */
  arrivalPlaceName?: string | null
  arrivalLatitude?: number | null
  arrivalLongitude?: number | null
  allParticipantYn: 'Y' | 'N'
  participantCount: number
  cancelYn: 'Y' | 'N'
  operatorNoticeContent?: string | null
  allNoticeContent?: string | null
  /** 탑승 마감시각 HHMM 4자리. MV 이동 일정 + 토큰 사용자 배정 교통수단 한정. @JsonInclude(NON_NULL) */
  boardingDeadlineTime?: string | null
}

/** `getEventScheduleList` OPTION 전용 접수 상태 — 공통코드 `OPTION_APPLICATION_STATUS` codeId (W/O/C) */
export type OptionApplicationStatus = 'W' | 'O' | 'C'

const OPTION_APPLICATION_STATUS_ALIASES: Record<string, OptionApplicationStatus> = {
  W: 'W',
  O: 'O',
  C: 'C',
  WAITING: 'W',
  OPEN: 'O',
  CLOSED: 'C',
}

export const normalizeOptionApplicationStatus = (
  value: string | null | undefined
): OptionApplicationStatus | undefined => {
  if (value == null) return undefined
  const upper = value.trim().toUpperCase()
  return OPTION_APPLICATION_STATUS_ALIASES[upper]
}

/**
 * 일자 그룹 내 옵션일정 세트 요약 (서버 `EventOptionScheduleSetListItemDtoV1` 등, getEventScheduleList 응답)
 * @see api-docs (일정 API — 일자별 일정 + 옵션세트 목록)
 */
export interface EventOptionScheduleSetListItem {
  optionScheduleNo: number
  optionScheduleCode: string
  optionScheduleName: string
  eventDate: string
  /** YYYYMMDDHHmm (12자) */
  startDatetime: string
  endDatetime: string
  allTargetYn: 'Y' | 'N'
  registrationDeadlineDate: string
  targetRegisteredCount: number
  targetDisplayText: string
  selectionCount: number
  activeItemCount: number
  requiresTargetRegistrationYn: 'Y' | 'N'
  requiresAutoAssignConfigYn: 'Y' | 'N'
  requiresCapacityWarningYn: 'Y' | 'N'
  /** OPTION 전용 — 접수 상태 (공통코드 `OPTION_APPLICATION_STATUS` codeId W/O/C). 통합 목록 `EventScheduleUnifiedDtoV1.applicationStatus` */
  applicationStatus?: OptionApplicationStatus
  /** 등록된 옵션(아이템) — 일정 상세 + detailList(구간) (서버 `EventOptionScheduleSetListItem` 내 옵션 행) */
  itemList: EventOptionScheduleSetListItemItem[]
}

/** 옵션세트 목록 응답 내 옵션(아이템) 한 줄의 상세 구간 (옵션 아이템의 detail).
 *  서버 스펙은 일반일정 DTO를 재사용 — 비이동 일정의 "장소"는 `departurePlaceName`이며
 *  길 안내는 출발/도착 분리(`departurePlaceGuideText`·`arrivalPlaceGuideText`)이다. */
export interface EventOptionScheduleSetListItemDetail {
  optionScheduleDetailNo?: number
  eventScheduleNo?: number
  eventScheduleCode?: string
  eventDate?: string
  sortOrder?: number
  startDatetime: string
  endDatetime: string
  scheduleType: string
  scheduleName?: string | null
  departurePlaceName?: string | null
  departureLatitude?: number | null
  departureLongitude?: number | null
  arrivalPlaceName?: string | null
  arrivalLatitude?: number | null
  arrivalLongitude?: number | null
  departurePlaceGuideText?: string | null
  arrivalPlaceGuideText?: string | null
  allParticipantYn?: string
  participantCount?: number
  cancelYn?: 'Y' | 'N'
  operatorNoticeContent?: string | null
  allNoticeContent?: string | null
  /** 탑승 마감시각 HHMM 4자리. MV 이동 일정 + 토큰 사용자 배정 교통수단 한정. @JsonInclude(NON_NULL) */
  boardingDeadlineTime?: string | null
}

/** 옵션세트 목록 응답 내 투어 옵션(아이템) 카드 */
export interface EventOptionScheduleSetListItemItem {
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  maxParticipantCount: number
  participantCount: number
  cancelYn: 'Y' | 'N'
  sortOrder: number
  detailList: EventOptionScheduleSetListItemDetail[]
}

/** today 응답 전용: 일정별 배정 교통수단 (서버 TodayAssignedTransportDtoV1) — scheduleList 항목에 포함 */
export interface TodayAssignedTransport {
  eventTransportNo: number
  eventScheduleNo: number
  scheduleCode: string
  scheduleName?: string
  transportType: string
  transportProviderName?: string
  transportIdentifier: string
  seatCapacityCount: number
  boardingDeadlineMinutes: number
  boardingDeadlineTime?: string | null
  /** 운영자만 — 참가자 null */
  boardingPassengerCount?: number | null
}

/** today 응답 전용: 일자별 배정 객실 (서버 TodayAssignedRoomDtoV1) */
export interface TodayAssignedRoom {
  eventRoomNo?: number
  roomName?: string
  roomType?: string
  roomNumber?: string
  assignmentStatus?: string
}

/** today 응답 날씨 정보 (서버 TodayWeatherInfoDtoV1) — 행사 단위·일자 단위 공용 */
export interface TodayWeatherInfo {
  /** YYYYMMDD (8자) */
  weatherDate: string
  weatherCondition?: string | null
  weatherCategoryCode?: string | null
  weatherIconCode: string
  maxTempC?: number | null
  minTempC?: number | null
  currentTempC?: number | null
}

/** 일자별 일정 그룹 (서버 EventScheduleDateGroupDtoV1) */
export interface EventScheduleDateGroup {
  eventDate: string
  monthDay: string
  dayOfWeek: string
  /** 레거시: `ScheduleListItem[]` 단독 응답 / 신규: `EventScheduleUnifiedDtoV1` NORMAL+OPTION 통합.
   *  getToday 응답에서는 각 행에 `assignedTransport`(항목별 단건)가 포함됨. */
  scheduleList: EventScheduleListRow[]
  /**
   * getToday 응답 전용 — 해당 날짜 배정 객실 (서버 TodayAssignedRoomDtoV1).
   * `getEventScheduleList` 응답에는 없음(항상 undefined).
   */
  assignedRoom?: TodayAssignedRoom
  /**
   * getToday 응답 전용 — 해당 일자(eventDate) 날씨 (서버 TodayWeatherInfoDtoV1).
   * `getEventScheduleList` 응답에는 없음(항상 undefined).
   */
  weatherInfo?: TodayWeatherInfo | null
}

/** 일정 등록 요청 — 서버 EventScheduleCreateRequestV1 (codegen Pick + 출발좌표 필수 보강)
 *
 * 비이동 일정도 출발지(`departurePlaceName`)는 필수. 도착지·도착좌표는 이동 MV 일정만.
 * 길 안내는 출발/도착 분리(`departurePlaceGuideText`·`arrivalPlaceGuideText`). 비이동은 departure 사용. */
export type InsertEventScheduleRequest = Pick<
  components['schemas']['EventScheduleCreateRequestV1'],
  | 'eventCode'
  | 'eventScheduleCode'
  | 'eventDate'
  | 'startDatetime'
  | 'endDatetime'
  | 'scheduleType'
  | 'scheduleName'
  | 'departurePlaceGuideText'
  | 'arrivalPlaceGuideText'
  | 'departurePlaceName'
  | 'departureLatitude'
  | 'departureLongitude'
  | 'arrivalPlaceName'
  | 'arrivalLatitude'
  | 'arrivalLongitude'
  | 'operatorNoticeContent'
  | 'allNoticeContent'
> & {
  /** 출발 좌표 — OAS optional 이나 FE 는 항상 값이 있어 required 선언 유지 */
  departureLatitude: number
  departureLongitude: number
}

/**
 * 일정 수정 요청 — 서버 EventScheduleUpdateRequestV1 (codegen Pick + 출발좌표 필수 보강).
 * 자연키 1-key: `eventScheduleCode`. `eventCode`는 서버가 schedule 조회 후 채움 (FE 송신 금지).
 */
export type UpdateEventScheduleRequest = Pick<
  components['schemas']['EventScheduleUpdateRequestV1'],
  | 'eventScheduleCode'
  | 'eventDate'
  | 'startDatetime'
  | 'endDatetime'
  | 'scheduleType'
  | 'scheduleName'
  | 'departurePlaceGuideText'
  | 'arrivalPlaceGuideText'
  | 'departurePlaceName'
  | 'departureLatitude'
  | 'departureLongitude'
  | 'arrivalPlaceName'
  | 'arrivalLatitude'
  | 'arrivalLongitude'
  | 'operatorNoticeContent'
  | 'allNoticeContent'
> & {
  /** 출발 좌표 — OAS optional 이나 FE 는 항상 값이 있어 required 선언 유지 */
  departureLatitude: number
  departureLongitude: number
}

/**
 * 일정 삭제(상태 변경) 요청 — 서버 EventScheduleDeleteRequestV1 (codegen Pick + 출발좌표 필수 보강)
 *
 * OpenAPI required (7개): `eventScheduleCode`, `eventDate`, `startDatetime`, `endDatetime`,
 * `scheduleType`, `scheduleName`, `departurePlaceName`.
 * `departureLatitude`, `departureLongitude` 는 OAS optional (FE 는 항상 값이 있어 required 선언 유지).
 * server-docs(`eventScheduleController.html` updateStateEventSchedule)는 `eventScheduleCode` 1-key 진입을 명시
 * — 부모 event 의 tenant scope 는 권한 anchor(selectScopeByEventScheduleCode) + SQL 레벨 dataScopeWhere 가 자동 가드.
 * FE 는 OAS required 7개 + optional 2개를 fat VO 패턴으로 전송 (서버가 단일 VO 를 update/delete 에 재사용).
 */
export type EventScheduleDeleteRequest = Pick<
  components['schemas']['EventScheduleDeleteRequestV1'],
  | 'eventScheduleCode'
  | 'eventDate'
  | 'startDatetime'
  | 'endDatetime'
  | 'scheduleType'
  | 'scheduleName'
  | 'departurePlaceName'
  | 'departureLatitude'
  | 'departureLongitude'
> & {
  /** 출발 좌표 — OAS optional 이나 FE 는 항상 값이 있어 required 선언 유지 */
  departureLatitude: number
  departureLongitude: number
}

/**
 * 일정 참가자 등록/수정 요청 — 서버 EventScheduleParticipantUpdateRequestV1 (codegen Pick + 리터럴 보강).
 * `eventScheduleCodeList` 최소 1개. `userClientNoList` 는 SELECTED 일 때 필수.
 */
export type EventScheduleParticipantUpdateRequestV1 = Pick<
  components['schemas']['EventScheduleParticipantUpdateRequestV1'],
  'eventCode' | 'eventScheduleCodeList' | 'participantScope' | 'userClientNoList'
> & {
  /** 참가자 범위 — ALL: 행사 전체 / SELECTED: 선택 인원 */
  participantScope: 'ALL' | 'SELECTED'
}

/** 일정 참가자 등록/수정 응답 (서버 EventScheduleParticipantUpdateResponseV1) */
export interface EventScheduleParticipantUpdateResponseV1 {
  /** 갱신된 일정 수 */
  updatedScheduleCount: number
}

// ─── 일정 참가자 조회 타입 ────────────────────────────────────────────────────

/** 일정 참가자 요약 조회 요청 — 서버 EventScheduleParticipantSummaryRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventScheduleParticipantSummaryRequestV1 = Pick<
  components['schemas']['EventScheduleParticipantSummaryRequestV1'],
  'eventScheduleCode'
>

/** 일정 참가자 요약 조회 응답 (서버 EventScheduleParticipantSummaryResponseV1) */
export interface EventScheduleParticipantSummaryResponseV1 {
  eventCode: string
  eventScheduleCode: string
  eventDate: string
  timeRangeText: string
  scheduleName: string
  participantCount: number
  allParticipantYn: 'Y' | 'N'
  scheduleShareYn: 'Y' | 'N'
}

/**
 * 일정 참가자 검색 항목 (BaseVO.searchList 단일 입력 — 2026-05 서버 통일).
 * 화이트리스트: NICKNAME (참가자명 hash equals, PII).
 */
export interface EventScheduleParticipantSearchDto {
  searchKey: 'NICKNAME'
  searchValue: string
  /** PII 키는 searchType 무시 (서버에서 hash equals 처리) */
  searchType?: 'L' | 'E'
}

/**
 * 일정 참가자 후보 목록 요청 — 서버 EventScheduleParticipantCandidateRequestV1 (codegen Pick + searchList 보강).
 * `pageNum`·`pageSize` 0 = 전체 조회.
 */
export type EventScheduleParticipantCandidateRequestV1 = Pick<
  components['schemas']['EventScheduleParticipantCandidateRequestV1'],
  'eventScheduleCode' | 'orgnzNo' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합. NICKNAME 만 지원 (PII hash equals) */
  searchList?: EventScheduleParticipantSearchDto[]
}

/** 일정 참가자 후보 DTO (서버 EventScheduleParticipantCandidateDtoV1) */
export interface EventScheduleParticipantCandidateDtoV1 {
  userClientNo: number
  userCode: string
  nickname: string
  orgnzName: string
  officePosition?: string
  officeDuty?: string
  /** 이미 일정 참가자 여부 */
  alreadyRegisteredYn: 'Y' | 'N'
  /** 선택 가능 여부 */
  selectableYn: 'Y' | 'N'
}

/**
 * 일정 등록 참가자 목록 요청 — 서버 EventScheduleParticipantRegisteredRequestV1 (codegen Pick + searchList 보강).
 * `pageNum`·`pageSize` 0 = 전체 조회.
 */
export type EventScheduleParticipantRegisteredRequestV1 = Pick<
  components['schemas']['EventScheduleParticipantRegisteredRequestV1'],
  'eventScheduleCode' | 'orgnzNo' | 'pageNum' | 'pageSize'
> & {
  /** 통합 검색 — BaseVO.searchList. OR 결합. NICKNAME 만 지원 (PII hash equals) */
  searchList?: EventScheduleParticipantSearchDto[]
}

/** 일정 등록 참가자 DTO (서버 EventScheduleParticipantRegisteredDtoV1) */
export interface EventScheduleParticipantRegisteredDtoV1 {
  userClientNo: number
  userCode: string
  nickname: string
  orgnzName: string
  officePosition?: string
  officeDuty?: string
}

/** 일정 참가자 체크인 목록 요청 (서버 EventScheduleParticipantCheckinRequestV1) */
export interface EventScheduleParticipantCheckinRequestV1 {
  /** 일정코드 — S(일반일정) 또는 O(옵션세트) 코드. `^[SO][0-9]{7}$` */
  scheduleCode: string
  /** 조직 필터 */
  orgnzNo?: number
  /** 페이지 번호 (0 = 전체 조회) */
  pageNum?: number
  /** 페이지 크기 (0 = 전체 조회) */
  pageSize?: number
}

/** 일정 참가자 체크인 DTO (서버 EventScheduleParticipantCheckinDtoV1) */
export interface EventScheduleParticipantCheckinDtoV1 {
  userClientNo: number
  userCode: string
  nickname: string
  orgnzName: string
  officePosition?: string
  officeDuty?: string
  /** 체크인 완료 여부 */
  checkinYn: 'Y' | 'N'
  /** 체크인 일시 */
  checkinAt?: string
}

// ─── 일정 참가자 파일 타입 ────────────────────────────────────────────────────

/**
 * 일정 참가자 엑셀 양식 다운로드 요청 (서버 EventScheduleParticipantExcelTemplateRequestV1)
 *
 * codegen 변환 보류 — 생성 OpenAPI 에 동명 스키마가 없고
 * (`downloadExcelEventScheduleParticipantTemplate` operation 은 requestBody 미기술 — 서버 스펙 갭),
 * 후보 `EventScheduleParticipantUploadRequestV1` 은 eventCode 없음·file 포함으로 필드 불일치.
 */
export interface EventScheduleParticipantExcelTemplateRequestV1 {
  eventCode: string
  eventScheduleCode: string
}

/** 옵션일정 접수대상자 엑셀 업로드 요청 — 서버 EventOptionScheduleTargetUploadRequestV1 (codegen Pick + 필수 보강)
 *  multipart/form-data — 권한 스코프 `optionScheduleCode`(부모 event client_no 검증).
 *  서버 스키마의 `eventCode`·`file` 은 `apiPostFormData` 인자로 별도 전달. */
export type EventOptionScheduleTargetUploadRequestV1 = Pick<
  components['schemas']['EventOptionScheduleTargetUploadRequestV1'],
  'optionScheduleCode'
> & {
  /** OAS optional — FE 기존 required 선언 유지 */
  optionScheduleCode: string
}

/** 엑셀 업로드 실패 항목 — OpenAPI `UploadFailRow` */
export type ScheduleParticipantUploadFailItem = UploadFailRow

/** 일정 참가자 엑셀 업로드 응답 — OpenAPI `UploadPayloadResponse` */
export type EventScheduleParticipantExcelUploadResponseV1 = UploadPayloadResponse

/** 옵션일정 접수대상자 엑셀 업로드 응답 — `UploadPayloadResponse` (+ 검증 통과 userCode 목록) */
export type EventOptionScheduleTargetExcelUploadResponseV1 = UploadPayloadResponse & {
  /** 전체 성공 시 저장·staging에 사용할 검증 통과 userCode (레거시 응답 `string[]`는 normalize 시 채움) */
  validatedUserCodeList?: string[]
}

/** `uploadExcelEventOptionScheduleTarget` raw 응답 — OpenAPI `string[]` 또는 `UploadPayloadResponse` */
export type EventOptionScheduleTargetExcelUploadRawResponseV1 =
  | string[]
  | EventOptionScheduleTargetExcelUploadResponseV1

/** 레거시 `string[]`·신규 `UploadPayloadResponse` 공통 정규화 */
export const normalizeOptionScheduleTargetExcelUploadResponse = (
  data: EventOptionScheduleTargetExcelUploadRawResponseV1,
): EventOptionScheduleTargetExcelUploadResponseV1 => {
  if (Array.isArray(data)) {
    return {
      success: true,
      totalCount: data.length,
      successCount: data.length,
      failCount: 0,
      validatedUserCodeList: data,
    }
  }
  return data
}

export const getOptionScheduleTargetValidatedUserCodes = (
  res: EventOptionScheduleTargetExcelUploadResponseV1,
): string[] => res.validatedUserCodeList ?? []

/** 일정 취소 요청 — 서버 EventScheduleCancelRequestV1 (codegen Pick — 전 필드 스칼라) */
export type EventScheduleCancelRequest = Pick<
  components['schemas']['EventScheduleCancelRequestV1'],
  'eventCode' | 'eventScheduleCodeList'
>

/** 일정 취소 응답 (서버 EventScheduleCancelResponseV1) */
export interface EventScheduleCancelResponse {
  cancelledScheduleCount: number
  notificationTargetCount: number
}

/** 공유 차단 항목 (서버 EventScheduleShareCheckBlockingItemDtoV1) */
export interface ScheduleShareBlockingItem {
  blockingType: 'DATE_WITHOUT_SCHEDULE' | 'PARTICIPANT_NOT_REGISTERED' | string
  eventDate?: string | null
  eventScheduleCode?: string | null
  optionScheduleCode?: string | null
  message: string
}

/** 일정 공유 가능 여부 확인 응답 (서버 EventScheduleShareCheckResponseV1) */
export interface EventScheduleShareCheckResponse {
  shareableYn: string
  blockingItemList: ScheduleShareBlockingItem[]
}

/** 일정 공유 응답 (서버 EventScheduleShareResponseV1) */
export interface EventScheduleShareResponse {
  scheduleShareYn: string
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../event/schedule/getEventScheduleDashboard — 일정 대시보드 조회
 * @param eventCode - 행사코드
 * @returns 일정 대시보드 응답
 */
export const getEventScheduleDashboard = (
  eventCode: string
): Promise<EventScheduleDashboardResponse> =>
  apiPost('/event/schedule/getEventScheduleDashboard', { eventCode })

/**
 * POST .../event/schedule/getEventScheduleList — 일정 목록 조회
 * @param eventCode - 행사코드
 * @param includeCancelledYn - 취소 일정 포함 여부 (Y/N)
 * @param viewDate - 조회 기준 일자 (선택)
 * @returns 일자별 일정 그룹 목록
 */
export const getEventScheduleList = (
  eventCode: string,
  includeCancelledYn: 'Y' | 'N',
  viewDate?: string
): Promise<EventScheduleDateGroup[]> =>
  apiPost<EventScheduleDateGroup[]>('/event/schedule/getEventScheduleList', {
    eventCode,
    includeCancelledYn,
    ...(viewDate !== undefined && { viewDate }),
  }).then((rows) =>
    rows.map((group) => ({
      ...group,
      scheduleList: (group.scheduleList ?? []).map(normalizeScheduleListRow),
    }))
  )

/**
 * POST .../event/schedule/insertEventSchedule — 일정 등록
 * @param data - 요청 데이터
 * @returns void
 */
export const insertEventSchedule = (data: InsertEventScheduleRequest): Promise<void> =>
  apiPost('/event/schedule/insertEventSchedule', data)

/**
 * POST .../event/schedule/updateEventSchedule — 일정 수정
 * @param data - 요청 데이터
 * @returns void
 */
export const updateEventSchedule = (data: UpdateEventScheduleRequest): Promise<void> =>
  apiPost('/event/schedule/updateEventSchedule', data)

/**
 * POST .../event/schedule/updateStateEventSchedule — 일정 삭제(상태 변경)
 *
 * OpenAPI `EventScheduleDeleteRequestV1` OAS required 7개 + optional 2개(departureLatitude, departureLongitude)를 fat VO 패턴으로 전송한다.
 *
 * @param data - 일정 삭제 요청 (OAS required 7개 + optional 2개 — eventCode 없음, 서버가 eventScheduleCode로 자동 조회)
 * @returns void
 */
export const updateStateEventSchedule = (data: EventScheduleDeleteRequest): Promise<void> =>
  apiPost('/event/schedule/updateStateEventSchedule', data)

/**
 * POST .../event/schedule/updateCancelEventSchedule — 일정 취소 (다건)
 * @param data - 요청 데이터
 * @returns 일정 취소 응답 (취소 건수, 알림 대상 수)
 */
export const updateCancelEventSchedule = (
  data: EventScheduleCancelRequest
): Promise<EventScheduleCancelResponse> =>
  apiPost('/event/schedule/updateCancelEventSchedule', data)

/**
 * POST .../event/schedule/getEventScheduleShareCheck — 일정 공유 가능 여부 확인
 * @param eventCode - 행사코드
 * @returns 공유 가능 여부 및 차단 항목 응답
 */
export const getEventScheduleShareCheck = (
  eventCode: string
): Promise<EventScheduleShareCheckResponse> =>
  apiPost('/event/schedule/getEventScheduleShareCheck', { eventCode })

/**
 * POST .../event/schedule/updateEventScheduleShare — 일정 공유
 * @param eventCode - 행사코드
 * @returns 일정 공유 응답
 */
export const updateEventScheduleShare = (eventCode: string): Promise<EventScheduleShareResponse> =>
  apiPost('/event/schedule/updateEventScheduleShare', { eventCode })

/**
 * POST .../event/schedule/participant/updateEventScheduleParticipant — 일정 참가자 등록/수정
 * @param data - 요청 데이터
 * @returns 갱신된 일정 수 응답
 */
export const updateEventScheduleParticipant = (
  data: EventScheduleParticipantUpdateRequestV1
): Promise<EventScheduleParticipantUpdateResponseV1> =>
  apiPost('/event/schedule/participant/updateEventScheduleParticipant', data)

/**
 * POST .../event/schedule/participant/getEventScheduleParticipantSummary — 일정 참가자 요약
 * @param eventScheduleCode - 일정코드
 * @returns 일정 참가자 요약 응답
 */
export const getEventScheduleParticipantSummary = (
  eventScheduleCode: string
): Promise<EventScheduleParticipantSummaryResponseV1> =>
  apiPost('/event/schedule/participant/getEventScheduleParticipantSummary', { eventScheduleCode })

/**
 * POST .../event/schedule/participant/getEventScheduleParticipantCandidateList — 전체 참가자 후보 목록
 * @param data - 요청 데이터
 * @returns 참가자 후보 목록 페이지 응답
 */
export const getEventScheduleParticipantCandidateList = (
  data: EventScheduleParticipantCandidateRequestV1
): Promise<PageResponse<EventScheduleParticipantCandidateDtoV1>> =>
  apiPost('/event/schedule/participant/getEventScheduleParticipantCandidateList', data)

/**
 * POST .../event/schedule/participant/getEventScheduleParticipantRegisteredList — 일정 등록 참가자 목록
 * @param data - 요청 데이터
 * @returns 일정 등록 참가자 목록 페이지 응답
 */
export const getEventScheduleParticipantRegisteredList = (
  data: EventScheduleParticipantRegisteredRequestV1
): Promise<PageResponse<EventScheduleParticipantRegisteredDtoV1>> =>
  apiPost('/event/schedule/participant/getEventScheduleParticipantRegisteredList', data)

/**
 * POST .../event/schedule/participant/getEventScheduleParticipantCheckinList — 일정 참가자 + 체크인 여부 목록 (운영자 확인용)
 * @param data - 요청 데이터 (scheduleCode: S/O 일정코드)
 * @returns 일정 참가자 체크인 목록 페이지 응답
 */
export const getEventScheduleParticipantCheckinList = (
  data: EventScheduleParticipantCheckinRequestV1
): Promise<PageResponse<EventScheduleParticipantCheckinDtoV1>> =>
  apiPost('/event/schedule/participant/getEventScheduleParticipantCheckinList', data)

/**
 * POST .../event/schedule/participant/file/downloadExcelEventScheduleParticipantTemplate — 일정 참가자 엑셀 양식 다운로드
 * @param data - 요청 데이터
 * @returns Blob (엑셀 양식 파일)
 */
export const downloadExcelEventScheduleParticipantTemplate = (
  data: EventScheduleParticipantExcelTemplateRequestV1
): Promise<Blob> =>
  apiPostBlob('/event/schedule/participant/file/downloadExcelEventScheduleParticipantTemplate', data)

/**
 * POST .../event/schedule/participant/file/uploadExcelEventScheduleParticipant — 일정 참가자 엑셀 업로드
 * @param file - 업로드할 파일
 * @param eventCode - 행사코드
 * @param eventScheduleCode - 일정코드
 * @returns 엑셀 업로드 결과 응답
 */
export const uploadExcelEventScheduleParticipant = (
  file: File,
  eventCode: string,
  eventScheduleCode: string
): Promise<EventScheduleParticipantExcelUploadResponseV1> =>
  apiPostFormData<EventScheduleParticipantExcelUploadResponseV1>(
    '/event/schedule/participant/file/uploadExcelEventScheduleParticipant', file, { eventCode, eventScheduleCode }
  )

/**
 * POST .../event/schedule/participant/file/downloadExcelEventOptionScheduleParticipantTemplate
 * — 옵션일정 접수대상자 엑셀 양식 다운로드 (서버 commit 1a26375 신설, 옵션일정 endpoint 분리)
 *
 * 요청 본문 없음(인증 컨텍스트만 사용). 응답은 ModelAndView/엑셀 파일.
 * @returns Blob (엑셀 양식 파일)
 */
export const downloadExcelEventOptionScheduleParticipantTemplate = (): Promise<Blob> =>
  apiPostBlob('/event/schedule/participant/file/downloadExcelEventOptionScheduleParticipantTemplate', {})

/**
 * POST .../event/schedule/participant/file/uploadExcelEventOptionScheduleTarget
 * — 옵션일정 접수대상자 엑셀 검증 (DB 미기록)
 *
 * multipart/form-data — 권한 anchor `eventCode`(selectScopeByEventCode).
 * 응답: `UploadPayloadResponse`(부분 실패·`failRowList`·`redisKey`) 또는 레거시 `string[]`(전체 성공).
 * `success === true` 일 때 `validatedUserCodeList`(또는 레거시 `string[]`)를 세트 `targetUserCodeList` 로 사용.
 *
 * @param file - 업로드할 파일
 * @param eventCode - 행사 코드 (필수, 권한 anchor)
 * @param optionScheduleCode - 옵션일정 코드 (선택, 기존 세트 정합 검증용)
 */
export const uploadExcelEventOptionScheduleTarget = (
  file: File,
  eventCode: string,
  optionScheduleCode?: string
): Promise<EventOptionScheduleTargetExcelUploadResponseV1> =>
  apiPostFormData<EventOptionScheduleTargetExcelUploadRawResponseV1>(
    '/event/schedule/participant/file/uploadExcelEventOptionScheduleTarget',
    file,
    optionScheduleCode ? { eventCode, optionScheduleCode } : { eventCode }
  ).then(normalizeOptionScheduleTargetExcelUploadResponse)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양(런타임 null·리터럴) 유지 + 키 존재만 서버 스키마로 검증.
// EventOptionScheduleSetListItem* 는 FE 매핑 출력형(생성물에 대응 스키마 없음) — 가드 비대상.

export type ScheduleOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EventScheduleDashboardResponse, components['schemas']['EventScheduleDashboardResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleUnifiedDtoV1, components['schemas']['EventScheduleUnifiedDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleUnifiedOptionItem, components['schemas']['OptionItem']>>,
  ExpectTrue<KeysMatchServer<EventScheduleListNestedDetail, components['schemas']['EventScheduleListDtoV1']>>,
  ExpectTrue<KeysMatchServer<ScheduleListItem, components['schemas']['EventScheduleListDtoV1']>>,
  ExpectTrue<KeysMatchServer<TodayAssignedTransport, components['schemas']['TodayAssignedTransportDtoV1']>>,
  ExpectTrue<KeysMatchServer<TodayAssignedRoom, components['schemas']['TodayAssignedRoomDtoV1']>>,
  ExpectTrue<KeysMatchServer<TodayWeatherInfo, components['schemas']['TodayWeatherInfoDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleDateGroup, components['schemas']['EventScheduleDateGroupDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleParticipantUpdateResponseV1, components['schemas']['EventScheduleParticipantUpdateResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleParticipantSummaryResponseV1, components['schemas']['EventScheduleParticipantSummaryResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleParticipantSearchDto, components['schemas']['SearchDto']>>,
  ExpectTrue<KeysMatchServer<EventScheduleParticipantCandidateDtoV1, components['schemas']['EventScheduleParticipantCandidateDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleParticipantRegisteredDtoV1, components['schemas']['EventScheduleParticipantRegisteredDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleCancelResponse, components['schemas']['EventScheduleCancelResponseV1']>>,
  ExpectTrue<KeysMatchServer<ScheduleShareBlockingItem, components['schemas']['EventScheduleShareCheckBlockingItemDtoV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleShareCheckResponse, components['schemas']['EventScheduleShareCheckResponseV1']>>,
  ExpectTrue<KeysMatchServer<EventScheduleShareResponse, components['schemas']['EventScheduleShareResponseV1']>>,
]
