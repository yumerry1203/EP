import type { EventOptionScheduleSetListItemItem } from '@repo/api/schedule'

import {
  toOptionScheduleItemDeleteRequest,
  toOptionScheduleSetDeleteRequest,
} from './optionScheduleDeletePayload'

describe('optionScheduleDeletePayload', () => {
  it('toOptionScheduleSetDeleteRequest — OAS required 6필드 매핑', () => {
    const result = toOptionScheduleSetDeleteRequest({
      optionScheduleNo: 100,
      optionScheduleCode: 'OPT001',
      optionScheduleName: '오전 옵션',
      eventDate: '20260601',
      startDatetime: '202606010900',
      endDatetime: '202606011200',
      allTargetYn: 'Y',
      registrationDeadlineDate: '20260528',
      targetRegisteredCount: 10,
      targetDisplayText: '10/20',
      selectionCount: 0,
      activeItemCount: 2,
      requiresTargetRegistrationYn: 'N',
      requiresAutoAssignConfigYn: 'N',
      requiresCapacityWarningYn: 'N',
      itemList: [],
    })
    expect(result).toEqual({
      optionScheduleNo: 100,
      eventDate: '20260601',
      optionScheduleName: '오전 옵션',
      registrationDeadlineDate: '20260528',
      startDatetime: '202606010900',
      endDatetime: '202606011200',
    })
  })

  it('toOptionScheduleItemDeleteRequest — OAS required 6필드 매핑', () => {
    const item: EventOptionScheduleSetListItemItem = {
      optionScheduleItemNo: 200,
      itemName: 'A코스',
      startDatetime: '202606010930',
      endDatetime: '202606011100',
      maxParticipantCount: 30,
      participantCount: 5,
      cancelYn: 'N',
      sortOrder: 1,
      detailList: [],
    }
    expect(toOptionScheduleItemDeleteRequest(item)).toEqual({
      optionScheduleItemNo: 200,
      itemName: 'A코스',
      maxParticipantCount: 30,
      sortOrder: 1,
      startDatetime: '202606010930',
      endDatetime: '202606011100',
    })
  })
})
