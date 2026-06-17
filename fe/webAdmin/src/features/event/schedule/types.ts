/**
 * 일정 feature 공통 타입
 * @see docs/ARCHITECTURE.md - features model 레이어
 */

import type { EventOptionScheduleSetListItem, ScheduleListItem } from '@repo/api/schedule'

/** 옵션 일정 카드 하위 세그먼트. `scheduleType`은 서버 일정과 동일하게 SCHEDULE_TYPE codeId (예: MV, ET, ML) */
export type ScheduleDepthItem = {
  id: string
  scheduleType: string
  time: string
  departure?: string
  destination?: string
  place?: string
  scheduleCode?: string
  /** 하위 구간만 취소된 경우(부모 일정은 유지) */
  isCanceled?: boolean
}

export type Schedule = {
  id: string
  title: string
  tag?: string | null
  time?: string
  /** 출발지·도착지 한 줄 표현 (목록·요약용). 상세 행은 departure / destination 사용 */
  location?: string
  departure?: string
  destination: string
  participantsCount: number
  maxParticipants?: number
  scheduleCode?: string
  isCanceled?: boolean
  isOptionSchedule?: boolean
  /** `getEventScheduleList` 옵션세트 `itemList` → `opt-item-` ID와 함께 `updateEventOptionScheduleItem`에 사용 */
  optionScheduleItemNo?: number
  /** 옵션 하위 일정의 시간대별 depth(이미지 피그마 구조). 없으면 단일 시간·출발·도착 행 */
  depthItems?: ScheduleDepthItem[]
  children?: Schedule[]
  /** 운영자 공지 내용 (서버 operatorNoticeContent) */
  operatorNoticeContent?: string | null
  /** 전체 공지 내용 (서버 allNoticeContent) */
  allNoticeContent?: string | null
  allocationInfo?: string
  /** 수정 모달용 원본 서버 응답. mapScheduleItem에서 주입 */
  _rawItem?: ScheduleListItem
  /**
   * 옵션일정 헤더·정렬키용 — API 옵션세트 요약 또는 통합 목록 OPTION을 `EventOptionScheduleSetListItem`으로 평준화한 값
   */
  sourceOptionSet?: EventOptionScheduleSetListItem
  /** `buildMergedDayRows` 보조 정렬번호 — 레거시 옵션 세트 줄·통합 OPTION 부모 줄 */
  mergedSortSecondaryNo?: number
  /**
   * 서버 통합 목록 OPTION 등 요약 카드 — 관리 액션(삭제·수정·참가자 등록 등) 미노출
   */
  suppressManagementChrome?: boolean
}

export type ScheduleDate = {
  id: string
  date: string
  day: string
  scheduleCount: number
  /** 통합 `scheduleList` OPTION 행에서 파생한 옵션일정 세트 (일정과 별도로 표시) */
  optionScheduleSets: EventOptionScheduleSetListItem[]
  schedules: Schedule[]
}

export type ScheduleItemProps = {
  schedule: Schedule
  /** 옵션 일정 그룹 내 표시 순서(1부터). `depthItems`가 있을 때 배지 `옵션 1`, `옵션 2` … */
  optionOrder?: number
  /** `false`면 취소된 depth 구간 숨김(목록「취소일정 함께보기」스위치와 동일) */
  showCanceledSchedules?: boolean
  /** `false`면 체크박스 자체를 숨김 */
  showCheckbox?: boolean
  checkboxId: string
  /** 체크박스 선택 상태 (controlled) */
  checked?: boolean
  /** 체크박스 상태 변경 콜백 */
  onCheckedChange?: (checked: boolean) => void
  /** `true`(기본)·생략: 일반 관리 버튼. 통합 목록 요약 카드 등에서 `false` */
  suppressManagementChrome?: boolean
  onAdminNoticeClick?: (schedule: Schedule) => void
  onPublicNoticeClick?: (schedule: Schedule) => void
  onParticipantInfoClick?: (scheduleId: string) => void
  onEditClick?: () => void
  onDeleteClick?: () => void
  /** 공유 후 옵션 아이템 취소 (`updateCancelEventOptionScheduleItem`) */
  onCancelClick?: () => void
  /** 옵션 아이템 참가자 등록 모달용 부모 옵션세트 PK — child schedule엔 PK가 없어 렌더 지점(ScheduleDayContent)에서 주입 (`updateEventOptionScheduleParticipant` 필수) */
  optionScheduleNo?: number
}

export type ScheduleNumberBadgeProps = {
  number: number
  isCanceled?: boolean
}

export type DetailItemProps = {
  label: string
  value: string
  isCanceled?: boolean
}

// --- 옵션일정 세트 등록 모달
export type OptionScheduleItem = {
  id: string
  originalId: string
  title: string
  location: string
  time: string
  maxParticipants: string
  isUnlimited: boolean
  autoAssign: boolean
}

export type OptionScheduleSetForm = {
  setName: string
  recipientType: 'all' | 'partial' | ''
  deadline: Date | undefined
  schedules: OptionScheduleItem[]
  notes: string
}

export type OptionScheduleSetModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate?: ScheduleDate
  /** API 옵션일정 세트 번호 — 있으면 수정(조회) 모드 */
  optionScheduleNo?: number
}

// --- 공지 모달
export type AdminNoticeModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  schedule?: Schedule
}

export type PublicNoticeModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  schedule?: Schedule
}

// --- 옵션일정 그룹 헤더
export type OptionScheduleHeaderProps = {
  schedule: Schedule
  scheduleDate: ScheduleDate
  onEdit?: () => void
  /** 세트 삭제 핸들러 — 일정공유 전(`isShared === false`)에만 전달, 없으면 버튼 미노출 */
  onDelete?: () => void
  onRecipientInfoClick?: () => void
  /** `getEventScheduleList`의 옵션세트 — 있으면 뱃지/개수/자동배정 알림을 API 값으로 표시 */
  sourceOptionSet?: EventOptionScheduleSetListItem
  /** 통합 목록 요약 등 — 미응답자 설정·옵션세트 수정 버튼 미노출 */
  suppressActions?: boolean
}

// --- 일정 등록/수정 통합 모달
export type ScheduleFormModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate?: ScheduleDate
  /** 수정 모드일 때 원본 서버 응답. 없으면 등록 모드 */
  initialData?: ScheduleListItem
}

export type AddOptionScheduleModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate?: ScheduleDate
  /** `insertEventOptionScheduleItem` 필수 */
  optionScheduleNo: number
  optionSetName?: string
}

export type EditOptionScheduleItemModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  selectedDate?: ScheduleDate
  /** `getEventOptionScheduleItem` / `updateEventOptionScheduleItem` */
  optionScheduleItemNo: number
}

// --- 참가자 정보 모달 (서버 `EventScheduleParticipant*DtoV1` 공통 필드)
export type ParticipantInfo = {
  userClientNo: number
  userCode: string
  nickname: string
  orgnzName: string
  officePosition?: string
  officeDuty?: string
  /** 서버가 선택불가로 내린 후보(`disabledYn==='Y'`) — 좌측 체크박스 비활성용. 옵션 접수대상자·아이템 참가자만 사용 */
  disabled?: boolean
}

export type ParticipantInfoModalProps = {
  open: boolean
  onOpenChange: (open: boolean) => void
  schedule?: Schedule
}

// --- 일정 목록 페이지 모달 상태 (단일 state로 관리, 한 번에 하나만 열림)
export type ScheduleModalState =
  | { type: 'optionScheduleSet'; selectedDate: ScheduleDate; optionScheduleNo?: number }
  | { type: 'adminNotice'; schedule: Schedule }
  | { type: 'publicNotice'; schedule: Schedule }
  | { type: 'addSchedule'; selectedDate: ScheduleDate }
  | {
      type: 'editSchedule'
      schedule: Schedule
      selectedDate: ScheduleDate
      rawItem: ScheduleListItem | undefined
    }
  | { type: 'editOptionScheduleItem'; selectedDate: ScheduleDate; optionScheduleItemNo: number }
  | {
      type: 'addOptionSchedule'
      selectedDate: ScheduleDate
      /** `insertEventOptionScheduleItem`의 `optionScheduleNo` */
      optionScheduleNo: number
      optionSetName?: string
    }
  | { type: 'participantInfo'; schedule: Schedule }
  | { type: 'optionScheduleRecipientInfo'; schedule: Schedule; optionScheduleSetName: string }
  | null
