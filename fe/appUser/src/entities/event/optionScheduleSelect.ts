import type { ScheduleOptionStepData } from '@repo/api/auth'
import type { EventOptionScheduleSetListItem } from '@repo/api/schedule'

/**
 * 옵션일정 "선택" 화면 공통 ViewModel.
 *
 * 두 진입점의 서버 타입을 정규화해 단일 공유 컴포넌트(`OptionScheduleSelectPopup`)가 소비한다.
 * - 로그인 Step5: `ScheduleOptionStepData`
 * - 행사 상세 변경/선택: `EventOptionScheduleSetListItem`
 */
export interface OptionScheduleSelectDetail {
  optionScheduleDetailNo: number
  startDatetime: string
  endDatetime: string
  scheduleType: string
  departurePlaceName: string
  arrivalPlaceName: string
  /** 이동(MV) 일정의 탑승 마감 시각 (HHMM 4자리, 비이동·교통수단 미배정 시 null) */
  boardingDeadlineTime?: string | null
}

export interface OptionScheduleSelectItem {
  optionScheduleItemNo: number
  itemName: string
  startDatetime: string
  endDatetime: string
  maxParticipantCount: number
  currentParticipantCount: number
  cancelYn: string
  detailList: OptionScheduleSelectDetail[]
}

export interface OptionScheduleSelectData {
  optionScheduleNo: number
  optionScheduleName: string
  eventDate: string
  registrationDeadlineDate: string
  /** 주요 안내사항 (있을 때만 동의 영역 노출). 서버 미제공 시 undefined */
  guideMessage?: string
  itemList: OptionScheduleSelectItem[]
}

/** 로그인 Step5 응답 → 공통 VM */
export const scheduleOptionStepDataToSelectData = (
  data: ScheduleOptionStepData,
): OptionScheduleSelectData => ({
  optionScheduleNo: data.optionScheduleNo,
  optionScheduleName: data.optionScheduleName,
  eventDate: data.eventDate,
  registrationDeadlineDate: data.registrationDeadlineDate,
  guideMessage: data.guideMessage || undefined,
  itemList: data.itemList.map((item) => ({
    optionScheduleItemNo: item.optionScheduleItemNo,
    itemName: item.itemName,
    startDatetime: item.startDatetime,
    endDatetime: item.endDatetime,
    maxParticipantCount: item.maxParticipantCount,
    currentParticipantCount: item.currentParticipantCount,
    cancelYn: item.cancelYn,
    detailList: item.detailList.map((detail) => ({
      optionScheduleDetailNo: detail.optionScheduleDetailNo,
      startDatetime: detail.startDatetime,
      endDatetime: detail.endDatetime,
      scheduleType: detail.scheduleType,
      departurePlaceName: detail.departurePlaceName,
      arrivalPlaceName: detail.arrivalPlaceName,
      boardingDeadlineTime: detail.boardingDeadlineTime,
    })),
  })),
})

/** 행사 상세 옵션세트(EventScheduleDateGroup 옵션세트) → 공통 VM */
export const eventOptionScheduleSetToSelectData = (
  set: EventOptionScheduleSetListItem,
): OptionScheduleSelectData => ({
  optionScheduleNo: set.optionScheduleNo,
  optionScheduleName: set.optionScheduleName,
  eventDate: set.eventDate,
  registrationDeadlineDate: set.registrationDeadlineDate,
  // 행사 상세 옵션세트에는 안내사항(guideMessage) 필드가 없음
  guideMessage: undefined,
  itemList: set.itemList.map((item) => ({
    optionScheduleItemNo: item.optionScheduleItemNo,
    itemName: item.itemName,
    startDatetime: item.startDatetime,
    endDatetime: item.endDatetime,
    maxParticipantCount: item.maxParticipantCount,
    currentParticipantCount: item.participantCount,
    cancelYn: item.cancelYn,
    detailList: item.detailList.map((detail, index) => ({
      optionScheduleDetailNo: detail.optionScheduleDetailNo ?? detail.eventScheduleNo ?? index,
      startDatetime: detail.startDatetime,
      endDatetime: detail.endDatetime,
      scheduleType: detail.scheduleType,
      departurePlaceName: detail.departurePlaceName ?? '',
      arrivalPlaceName: detail.arrivalPlaceName ?? '',
      boardingDeadlineTime: detail.boardingDeadlineTime,
    })),
  })),
})
