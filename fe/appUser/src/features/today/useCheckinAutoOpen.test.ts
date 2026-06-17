import type { TodayCheckinSchedule } from '@repo/api/today'

import { pickNextCheckinScheduleCode } from './useCheckinAutoOpen'

const schedule = (scheduleCode: string): TodayCheckinSchedule => ({
  scheduleClassification: 'NORMAL',
  scheduleCode,
  scheduleName: `일정 ${scheduleCode}`,
  scheduleType: 'NM',
  startDatetime: '202606121200',
  endDatetime: '202606121300',
  departurePlaceName: '서울역',
})

describe('pickNextCheckinScheduleCode', () => {
  it('빈 목록이면 null', () => {
    expect(pickNextCheckinScheduleCode([], [])).toBeNull()
  })

  it('미dismiss 일정이 없으면 null', () => {
    const list = [schedule('S0000001')]
    expect(pickNextCheckinScheduleCode(list, ['S0000001'])).toBeNull()
  })

  it('임박순(서버 정렬) 가장 앞 일정을 고른다', () => {
    const list = [schedule('S0000001'), schedule('O0000002')]
    expect(pickNextCheckinScheduleCode(list, [])).toBe('S0000001')
  })

  it('앞 일정이 dismiss 되면 다음(시간순) 일정을 고른다', () => {
    const list = [schedule('S0000001'), schedule('O0000002')]
    expect(pickNextCheckinScheduleCode(list, ['S0000001'])).toBe('O0000002')
  })
})
