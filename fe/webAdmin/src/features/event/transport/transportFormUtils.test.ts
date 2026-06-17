/**
 * 교통편 폼 유틸 테스트 — boarding deadline minutes 복원
 */
import type {
  EventTransportListItem,
  EventTransportScheduleListItem,
} from '@repo/api/event-transport'

import {
  listReusableTransportsFromSchedules,
  resolveBoardingMinutesForForm,
} from './transportForm.utils'

type BoardingItem = Pick<EventTransportListItem, 'boardingDeadlineMinutes'>

describe('resolveBoardingMinutesForForm', () => {
  it('boardingDeadlineMinutes 가 있으면 그대로 반환한다', () => {
    expect(resolveBoardingMinutesForForm({ boardingDeadlineMinutes: 10 })).toBe(10)
  })

  it('0 (출발 시점) 도 반환한다', () => {
    expect(resolveBoardingMinutesForForm({ boardingDeadlineMinutes: 0 })).toBe(0)
  })

  it('큰 값도 그대로 반환한다', () => {
    expect(resolveBoardingMinutesForForm({ boardingDeadlineMinutes: 9999 })).toBe(9999)
  })

  it('null 이면 null 반환한다', () => {
    const item = { boardingDeadlineMinutes: null } as unknown as BoardingItem
    expect(resolveBoardingMinutesForForm(item)).toBeNull()
  })

  it('undefined 이면 null 반환한다', () => {
    const item = { boardingDeadlineMinutes: undefined } as unknown as BoardingItem
    expect(resolveBoardingMinutesForForm(item)).toBeNull()
  })
})

describe('listReusableTransportsFromSchedules', () => {
  const makeItem = (
    overrides: Partial<EventTransportListItem>,
  ): EventTransportListItem => ({
    eventTransportNo: 1,
    eventScheduleNo: 1,
    transportType: 'BUS',
    transportIdentifier: '12가3456',
    seatCapacityCount: 40,
    boardingDeadlineMinutes: 30,
    boardingDeadlineTime: '0930',
    sortOrder: 0,
    assignedCount: 0,
    transportProviderName: null,
    ...overrides,
  })

  const schedules: EventTransportScheduleListItem[] = [
    {
      eventScheduleNo: 1,
      eventScheduleCode: 'A',
      scheduleName: '일정 A',
      eventDate: '20260601',
      startDatetime: '202606010800',
      endDatetime: '202606011200',
      participantConfirmedCount: 0,
      participantTargetCount: 0,
      assignedCount: 0,
      assignTargetCount: 0,
      assignmentStatus: 'BF',
      transportList: [makeItem({ eventTransportNo: 1, transportType: 'BUS' })],
    },
    {
      eventScheduleNo: 2,
      eventScheduleCode: 'B',
      scheduleName: '일정 B',
      eventDate: '20260602',
      startDatetime: '202606020800',
      endDatetime: '202606021200',
      participantConfirmedCount: 0,
      participantTargetCount: 0,
      assignedCount: 0,
      assignTargetCount: 0,
      assignmentStatus: 'BF',
      transportList: [
        makeItem({
          eventTransportNo: 2,
          transportType: 'AIR',
          transportProviderName: '대한항공',
          transportIdentifier: 'KE001',
        }),
      ],
    },
  ]

  it('BUS 유형만 필터링한다', () => {
    const result = listReusableTransportsFromSchedules(schedules, 'BUS')
    expect(result).toHaveLength(1)
    expect(result[0]?.transportType).toBe('BUS')
  })

  it('AIR 유형만 필터링한다', () => {
    const result = listReusableTransportsFromSchedules(schedules, 'AIR')
    expect(result).toHaveLength(1)
    expect(result[0]?.transportProviderName).toBe('대한항공')
  })

  it('excludeEventTransportNo 로 자기 자신을 제외한다', () => {
    const result = listReusableTransportsFromSchedules(schedules, 'AIR', 2)
    expect(result).toHaveLength(0)
  })
})
