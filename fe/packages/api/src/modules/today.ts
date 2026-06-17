import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import {
  normalizeScheduleListRow,
  type EventScheduleDateGroup,
  type TodayWeatherInfo,
} from './schedule'

export type { TodayWeatherInfo }

// ─── 타입 ────────────────────────────────────────────────────────────────────

/**
 * TODAY 조회 요청 — 서버 TodayGetRequestV1 에서 의미 필드 Pick (OpenAPI codegen).
 * timestamp·eventCode 는 생성 타입 참조 → 서버 필드명 변경 시 컴파일 에러.
 * includeCancelledYn 은 서버 스키마가 loose `string` 이라 FE 리터럴(`'Y'|'N'`)로 교차(&) 보강.
 */
export type TodayGetRequest = Pick<
  components['schemas']['TodayGetRequestV1'],
  'timestamp' | 'eventCode'
> & {
  /** 취소 일정 포함 여부 ('Y' | 'N'). 미지정 시 서버 기본값 */
  includeCancelledYn?: 'Y' | 'N'
  /** 교통(MV) 일정만 조회 ('Y' | 'N'). 미지정 시 서버에서 'N' 정규화 — 교통 배차 화면 전용 */
  transportOnlyYn?: 'Y' | 'N'
}

/**
 * 응답 분류 (서버 정본).
 * - `EMPTY`: case 2 (진행중 0 + 예정 0) 또는 eventCode 매칭 실패
 * - `SINGLE_EVENT_DETAIL`: case 1 (진행중 1건, 당일 일정) 또는 case 4 (예정 1건, 첫날 일정)
 * - `MULTI_EVENT_LIST`: case 3 (진행중 ≥ 2) 또는 case 5 (예정 ≥ 2 + firstEventDday)
 */
export type TodayViewType = 'EMPTY' | 'SINGLE_EVENT_DETAIL' | 'MULTI_EVENT_LIST'

export interface TodayEventListItem {
  eventNo: number
  eventCode: string
  eventName: string
  /** 행사 시작일 — MMdd (4자, 서버 정본) */
  eventStartDate: string
  eventStartDayOfWeek: string
  /** 행사 종료일 — MMdd (4자, 서버 정본) */
  eventEndDate: string
  eventEndDayOfWeek: string
  eventPlaceName: string
  /** 각 행사 시작 D-day. 지났거나 당일이면 "D-DAY", 미래면 "D-N" (서버 정본 2026-06: 행사 단위로 이동) */
  firstEventDday?: string | null
  /** 각 행사 첫날(start_date) 날씨 (서버 정본 2026-06: 행사 단위로 이동). row 부재 시 미출력 */
  weatherInfo?: TodayWeatherInfo | null
}

export interface TodayManagerContact {
  contactName: string
  contactNumber: string
}

/** 단체복 옵션 (서버 UniformOptionDtoV1) */
export interface TodayUniformOption {
  uniformOptionNo?: number
  optionName: string
}

/** 단체복 정보 (서버 TodayUniformInfoDtoV1) */
export interface TodayUniformInfo {
  uniformCategoryName?: string
  selectedUniformOptionNo?: number
  optionList?: TodayUniformOption[]
  /** 단체복 접수 마감일 YYYYMMDD (서버 TodayUniformInfoDtoV1 신규 필수 필드) */
  uniformInputDeadlineDate: string
}

/**
 * 행사 상세 (SINGLE 모드만) — 서버 `TodayEventDetailDtoV1 extends TodayEventListDtoV1`.
 * list 행 10필드(식별자 + firstEventDday/weatherInfo) + 상세 4필드(notice/manager/schedule/uniform) 모두 포함.
 */
export interface TodayEventDetail extends TodayEventListItem {
  eventNotice?: string | null
  managerContactList: TodayManagerContact[]
  /**
   * 해당 날짜(timestamp)의 일정 그룹 — 단일 객체 (서버 정본: 배열→단일, TodayEventDetailDtoV1)
   */
  scheduleDateGroup: EventScheduleDateGroup
  /** 단체복 정보 (서버 TodayUniformInfoDtoV1) */
  uniformInfo?: TodayUniformInfo | null
}

/**
 * 체크인 임박 일정 (서버 TodayCheckinScheduleDtoV1) — 진행중 행사 기준, 체크인 안내 윈도우
 * (시작 N분 전, 교통 일정은 탑승마감 N분 전)에 들면서 본인이 아직 체크인하지 않은 일정 1건.
 * NORMAL=일반일정(S코드), OPTION=옵션일정 상세(O코드·세트명으로 일정명 대체).
 * 교통(이동) 일정은 출발/도착 장소명 + 교통수단·탑승마감시각을 담고, 비교통 일정은 출발장소명만.
 */
export interface TodayCheckinSchedule {
  /** 일정 구분 (NORMAL=일반일정, OPTION=옵션일정 세트) */
  scheduleClassification: 'NORMAL' | 'OPTION'
  /** 일정 코드 (NORMAL=S코드, OPTION=O코드(세트)) */
  scheduleCode: string
  /** 일정명 (옵션일정 상세는 세트명으로 대체) */
  scheduleName: string
  scheduleType: string
  /** 시작일시 YYYYMMDDHHMM */
  startDatetime: string
  /** 종료일시 YYYYMMDDHHMM */
  endDatetime: string
  /** 출발장소명 (비-이동 일정은 단일 장소명) */
  departurePlaceName: string
  /** 도착장소명 (이동 일정 한정) */
  arrivalPlaceName?: string | null
  /** 탑승마감시각 (교통수단 배정 일정 한정, HHMI) */
  boardingDeadlineTime?: string | null
  /** 교통수단유형 (교통수단 배정 일정 한정) */
  transportType?: string | null
  /** 교통수단제공업체명 (교통수단 배정 일정 한정) */
  transportProviderName?: string | null
  /** 교통수단식별자 (교통수단 배정 일정 한정) */
  transportIdentifier?: string | null
}

export interface TodayGetResponse {
  viewType: TodayViewType
  /** 행사 목록 — 각 행사에 firstEventDday·weatherInfo 부착 (서버 정본 2026-06: 최상위 firstEventDday 제거) */
  eventList: TodayEventListItem[]
  eventDetail?: TodayEventDetail | null
  /** 체크인 임박 일정 목록 (진행중 행사 기준, 대상 없으면 빈 목록). 서버 @JsonInclude(NON_NULL) */
  checkinScheduleList?: TodayCheckinSchedule[]
}

const normalizeTodayScheduleGroup = (
  group: EventScheduleDateGroup,
): EventScheduleDateGroup => ({
  ...group,
  scheduleList: (group.scheduleList ?? []).map(normalizeScheduleListRow),
})

const normalizeTodayResponse = (response: TodayGetResponse): TodayGetResponse => {
  if (!response.eventDetail?.scheduleDateGroup) return response
  return {
    ...response,
    eventDetail: {
      ...response.eventDetail,
      scheduleDateGroup: normalizeTodayScheduleGroup(
        response.eventDetail.scheduleDateGroup,
      ),
    },
  }
}

const buildTimestamp = (date = new Date()): string => {
  const yyyy = String(date.getFullYear())
  const MM = String(date.getMonth() + 1).padStart(2, '0')
  const dd = String(date.getDate()).padStart(2, '0')
  const HH = String(date.getHours()).padStart(2, '0')
  const mm = String(date.getMinutes()).padStart(2, '0')
  return `${yyyy}${MM}${dd}${HH}${mm}`
}

/**
 * POST .../today/getToday — 앱 TODAY 홈 데이터 조회.
 * `timestamp`는 서버 필수값이므로 호출 시점 기준으로 자동 채운다.
 */
export const getToday = (
  params: Partial<Omit<TodayGetRequest, 'timestamp'>> & { timestamp?: string } = {},
): Promise<TodayGetResponse> =>
  apiPost<TodayGetResponse>('/today/getToday', {
    timestamp: params.timestamp ?? buildTimestamp(),
    ...params,
  }).then(normalizeTodayResponse)

// ─── 체크인 ──────────────────────────────────────────────────────────────────

/** 체크인 요청 — S+7(일반일정) 또는 O+7(옵션세트) */
export interface TodayCheckinRequest {
  scheduleCode: string
}

/** 체크인 응답 (서버 TodayCheckinResponseDtoV1) */
export interface TodayCheckinResponse {
  scheduleCode: string
  scheduleClassification: 'NORMAL' | 'OPTION'
  checkinAt: string
  alreadyCheckedInYn: 'Y' | 'N'
}

/**
 * POST .../today/insertScheduleCheckin — 일정 체크인 (self).
 * `scheduleCode`: S+7(일반일정) 또는 O+7(옵션세트).
 */
export const insertScheduleCheckin = (params: TodayCheckinRequest): Promise<TodayCheckinResponse> =>
  apiPost<TodayCheckinResponse>('/today/insertScheduleCheckin', params)
