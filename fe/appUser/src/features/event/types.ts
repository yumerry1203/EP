// 도메인 타입은 entities 에서 관리 — re-export 로 하위 호환 유지
export type {
  AttendanceStatus,
  Event,
  EventStaffContact,
  EventStatus,
  Option,
  OptionChoiceItem,
  RoomInfo,
  ScheduleItem,
  Transportation,
} from '@/entities/event/types'
