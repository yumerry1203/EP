import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'

import type { ScheduleTagType } from '@/shared/ui/schedule-tag'

/**
 * 행사 진행 상태 — 서버 `EVENT_PROGRESS_STATUS` codeId (`EventListDto.progressStatus` 등: P / IP / C / X)
 *
 * 라벨은 `@repo/common-code` `useCodeList('EVENT_PROGRESS_STATUS')` 에서 동적으로 가져온다.
 */
export type EventStatus = string

export type AttendanceStatus = 'pending' | 'accepted' | 'declined'

/** 행사 운영자 연락처 — 서버 `StaffContact` 와 동일 필드 */
export interface EventStaffContact {
  contactName: string
  contactNumber: string
  messengerId?: string | null
}

export interface Event {
  id: string
  /** 행사 PK — 교통·객실 등 하위 API 요청에 사용 */
  eventNo?: number
  name: string
  schedule: string
  /** 행사 시작일 원본 (YYYYMMDD) — D-day 계산용 */
  startDate: string
  /** 행사 종료일 원본 (YYYYMMDD) */
  endDate: string
  location: string
  status: EventStatus
  /**
   * 사용자의 행사 참가 상태 — getEvent 의 본인 `participationStatus`(PARTICIPATION_STATUS: W/P/NP, 타입상 L)를
   * `participationServerToAttendance` 로 정규화한 값.
   */
  participationStatus?: 'accepted' | 'declined' | 'pending'
  /**
   * 일정 공유 여부 (`getEventList` 행의 `scheduleShareYn` === 'Y').
   */
  isScheduleShared?: boolean
  /** 행사 마감일 (YYYYMMDD) — `getEvent` `eventDeadlineDate`. 참가 상태 변경 안내 표시용 */
  eventDeadlineDate?: string | null
  /** 행사 안내(설명) — `getEvent` `eventDescription` */
  eventDescription?: string | null
  /** 행사 문의 연락처 — `getEvent` `staffContactList` */
  staffContactList?: EventStaffContact[]
}

export interface ScheduleItem {
  id: string
  /** 일정이 속한 일자 (YYYYMMDD, `EventScheduleDateGroup.eventDate`) */
  eventDate?: string
  /** 행사 PK — 교통 API 등 */
  eventNo?: number
  /** 일정 PK — 교통 목록 API */
  eventScheduleNo?: number
  title: string
  startTime: string
  endTime: string
  /**
   * 장소 대표 텍스트 (목록 카드 표시용).
   * 이동형 일정은 arrivalPlaceName, 그 외는 departurePlaceName 우선.
   * ScheduleCard의 장소 행에 사용.
   */
  location: string
  /** 출발지 (departurePlaceName). 이동형 외에는 빈 문자열일 수 있음 */
  departure: string
  /** 출발지 위도 (서버 departureLatitude) */
  departureLat?: number | null
  /** 출발지 경도 (서버 departureLongitude) */
  departureLng?: number | null
  /** 도착지 (arrivalPlaceName). 이동형 외에는 빈 문자열일 수 있음 */
  destination: string
  /** 도착지 위도 (서버 arrivalLatitude) */
  arrivalLat?: number | null
  /** 도착지 경도 (서버 arrivalLongitude) */
  arrivalLng?: number | null
  optionNum: number
  type: ScheduleTagType
  peopleNum: number
  checkInNum: number
  adminNoti: string
  eventNoti: string
  mapNoti: string
  isCancel: boolean
  /**
   * OPTION 행 전용 — itemList(코스A/B/C 등) + 각 item.detailList 펼침에 사용.
   * `flattenSchedulesWithOptionSummariesFromGroups`가 OPTION 행에만 채운다.
   */
  optionSet?: EventOptionScheduleSetListItem
}

export interface Transportation {
  /** UI 관례 값. 서버 교통 API `transportType` 은 `BUS` \| `AIR` 만 제공 (`EventTransportListItem`) */
  type: 'plane' | 'train' | 'bus' | 'car'
  airline?: string
  number: string
  departure: string
  destination: string
  depTime: string
  arrTime: string
  /** 탑승 마감 안내 (예: "출발시간 30분 전") */
  deadlineTime?: string
}

export interface RoomInfo {
  /** 숙소·호텔명 (카드 상단) */
  propertyName?: string
  type: string
  num: string
  mate: string[]
  /** 카드 하단 일정 문구 (예: 일정 26.05.05(화)) */
  stayScheduleLabel?: string
}

/** 단체복/옵션일정 카드 · 바텀시트 선택지 */
export interface OptionChoiceItem {
  value: string
  label: string
}

/** 행사 상세 단체복·옵션일정 카드 모델 (features/today, features/events 공유) */
export interface Option {
  title: string
  /** 현재 선택된 옵션 라벨 (빈 문자열이면 미선택) */
  option: string
  /** 접수 마감일 표시 (예: 26.01.01(월)) */
  date: string
  /** 마감일 YYYYMMDD — 당일 23:59까지 유효, 익일부터 버튼 숨김 */
  deadlineYmd: string
  /** 바텀시트 라디오 목록 — 생략 시 상위에서 주입 */
  choices?: OptionChoiceItem[]
}
