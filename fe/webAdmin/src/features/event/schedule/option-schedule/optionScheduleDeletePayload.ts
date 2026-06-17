import type {
  EventOptionScheduleItemDeleteRequestV1,
  EventOptionScheduleSetDeleteRequestV1,
} from '@repo/api/event-option-schedule'
import type {
  EventOptionScheduleSetListItem,
  EventOptionScheduleSetListItemItem,
} from '@repo/api/schedule'

/** `EventOptionScheduleSetListItem` → OAS `EventOptionScheduleSetDeleteRequestV1` required 6필드 */
export const toOptionScheduleSetDeleteRequest = (
  set: EventOptionScheduleSetListItem,
): EventOptionScheduleSetDeleteRequestV1 => ({
  optionScheduleNo: set.optionScheduleNo,
  eventDate: set.eventDate,
  optionScheduleName: set.optionScheduleName,
  registrationDeadlineDate: set.registrationDeadlineDate,
  startDatetime: set.startDatetime,
  endDatetime: set.endDatetime,
})

/** `EventOptionScheduleSetListItemItem` → OAS delete/cancel request required 6필드 */
export const toOptionScheduleItemDeleteRequest = (
  item: EventOptionScheduleSetListItemItem,
): EventOptionScheduleItemDeleteRequestV1 => ({
  optionScheduleItemNo: item.optionScheduleItemNo,
  itemName: item.itemName,
  maxParticipantCount: item.maxParticipantCount,
  sortOrder: item.sortOrder,
  startDatetime: item.startDatetime,
  endDatetime: item.endDatetime,
})
