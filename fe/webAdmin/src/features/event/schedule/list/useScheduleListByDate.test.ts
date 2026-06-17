import type {
  EventScheduleDateGroup,
  EventScheduleListRow,
  EventScheduleUnifiedDtoV1,
  ScheduleListItem,
} from '@repo/api/schedule'

import { mapDateGroup } from './useScheduleListByDate'

// 최소 필드만 채운 픽스처 (schedule-row-normalize.test.ts 와 동일 패턴)
const normalRow = (over: Partial<EventScheduleUnifiedDtoV1> = {}): EventScheduleListRow =>
  ({
    scheduleClassification: 'NORMAL',
    eventDate: '20260101',
    startDatetime: '202601010900',
    endDatetime: '202601011000',
    scheduleNo: 1,
    scheduleCode: 'SCH-1',
    scheduleName: '조식',
    scheduleType: 'ML',
    allParticipantYn: 'Y',
    participantCount: 0,
    cancelYn: 'N',
    ...over,
  }) as unknown as EventScheduleListRow

const optionRow = (over: Partial<EventScheduleUnifiedDtoV1> = {}): EventScheduleListRow =>
  ({
    scheduleClassification: 'OPTION',
    eventDate: '20260101',
    startDatetime: '202601011000',
    endDatetime: '202601011100',
    scheduleNo: 10,
    scheduleCode: 'OPT-10',
    scheduleName: '투어 세트',
    allParticipantYn: 'Y',
    participantCount: 0,
    itemList: [],
    ...over,
  }) as unknown as EventScheduleListRow

const legacyRow = (over: Partial<ScheduleListItem> = {}): EventScheduleListRow =>
  ({
    eventScheduleNo: 99,
    eventScheduleCode: 'LEG-99',
    eventDate: '20260101',
    startDatetime: '202601010800',
    endDatetime: '202601010830',
    scheduleType: 'ET',
    scheduleName: '레거시 일정',
    allParticipantYn: 'Y',
    participantCount: 0,
    cancelYn: 'N',
    ...over,
  }) as unknown as EventScheduleListRow

const group = (scheduleList: EventScheduleListRow[]): EventScheduleDateGroup => ({
  eventDate: '20260101',
  monthDay: '0101',
  dayOfWeek: '목',
  scheduleList,
})

describe('mapDateGroup — scheduleCount (헤더 "일정 N건")', () => {
  it('옵션일정 세트를 카운트에 포함한다 (펼친 목록에 번호 카드로 렌더되므로)', () => {
    const result = mapDateGroup(group([normalRow(), optionRow()]))

    expect(result.schedules).toHaveLength(1)
    expect(result.optionScheduleSets).toHaveLength(1)
    // 일반 1 + 옵션 세트 1 = 2 (기존 버그: 옵션 제외하고 1만 셌음)
    expect(result.scheduleCount).toBe(2)
  })

  it('취소된 일반 일정은 카운트에서 제외한다 (번호를 받지 않으므로)', () => {
    const result = mapDateGroup(
      group([normalRow({ scheduleNo: 1 }), normalRow({ scheduleNo: 2, cancelYn: 'Y' }), optionRow()]),
    )

    // schedules 에는 취소 일정도 들어오지만(취소일정 함께보기용)
    expect(result.schedules).toHaveLength(2)
    // 카운트는 취소 제외 일반 1 + 옵션 세트 1 = 2
    expect(result.scheduleCount).toBe(2)
  })

  it('옵션일정 세트만 있어도 카운트한다', () => {
    const result = mapDateGroup(group([optionRow()]))

    expect(result.schedules).toHaveLength(0)
    expect(result.optionScheduleSets).toHaveLength(1)
    expect(result.scheduleCount).toBe(1)
  })

  it('레거시 일정 행도 일반 일정으로 카운트한다', () => {
    const result = mapDateGroup(group([legacyRow(), normalRow(), optionRow()]))

    // 레거시 1 + 일반 1 + 옵션 세트 1 = 3
    expect(result.scheduleCount).toBe(3)
  })
})
