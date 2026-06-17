import { z } from 'zod'

import {
  addScheduleTimeRangeZodIssues,
  EMPTY_SCHEDULE_TIME_RANGE,
  isScheduleTimeRangeHmValid,
  scheduleTimeRangeFromDatetime12,
  scheduleTimeRangeToApiDatetimes,
  scheduleTimeRangeZodFields,
} from '@/features/event/schedule/_shared/form-fields/scheduleTimeRange'

const parseWithTimeRange = (
  values: typeof EMPTY_SCHEDULE_TIME_RANGE,
  options?: Parameters<typeof addScheduleTimeRangeZodIssues>[2],
) => {
  const schema = z.object(scheduleTimeRangeZodFields).superRefine((data, ctx) => {
    addScheduleTimeRangeZodIssues(data, ctx, options)
  })
  return schema.safeParse(values)
}

describe('scheduleTimeRange', () => {
  it('strict: 유효한 시간 범위는 통과한다', () => {
    expect(
      parseWithTimeRange({
        startHour: '09',
        startMinute: '00',
        endHour: '10',
        endMinute: '00',
      }).success,
    ).toBe(true)
  })

  it('strict: 종료가 시작 이하이면 실패한다', () => {
    const result = parseWithTimeRange(
      {
        startHour: '10',
        startMinute: '00',
        endHour: '09',
        endMinute: '00',
      },
      { errorPath: 'startHour' },
    )
    expect(result.success).toBe(false)
  })

  it('strict: 잘못된 숫자는 실패한다', () => {
    expect(
      parseWithTimeRange({
        ...EMPTY_SCHEDULE_TIME_RANGE,
        startHour: 'abc',
        startMinute: '00',
        endHour: '10',
        endMinute: '00',
      }).success,
    ).toBe(false)
  })

  it('presence: 일부만 채워지면 실패한다', () => {
    const result = parseWithTimeRange(
      {
        startHour: '09',
        startMinute: '',
        endHour: '10',
        endMinute: '00',
      },
      { mode: 'presence' },
    )
    expect(result.success).toBe(false)
  })

  it('scheduleTimeRangeFromDatetime12 / ToApiDatetimes 가 대칭이다', () => {
    const fromApi = scheduleTimeRangeFromDatetime12('202605260930', '202605261045')
    expect(fromApi).toEqual({
      startHour: '09',
      startMinute: '30',
      endHour: '10',
      endMinute: '45',
    })

    const toApi = scheduleTimeRangeToApiDatetimes('20260526', fromApi)
    expect(toApi).toEqual({
      startDatetime: '202605260930',
      endDatetime: '202605261045',
    })
  })

  it('strict: errorPath를 커스터마이즈할 수 있다 (scheduleFormValidationSchema는 time)', () => {
    const result = parseWithTimeRange(
      {
        startHour: '',
        startMinute: '',
        endHour: '',
        endMinute: '',
      },
      { errorPath: 'time' },
    )
    expect(result.success).toBe(false)
    if (result.success) return
    expect(result.error.issues[0]?.path).toEqual(['time'])
  })

  it('presence: 시작·종료 시각이 동일하면 실패한다', () => {
    const result = parseWithTimeRange(
      { startHour: '09', startMinute: '30', endHour: '09', endMinute: '30' },
      { mode: 'presence' },
    )
    expect(result.success).toBe(false)
  })

  it('isScheduleTimeRangeHmValid 가 범위를 검사한다', () => {
    expect(isScheduleTimeRangeHmValid(9, 0, 10, 0)).toBe(true)
    expect(isScheduleTimeRangeHmValid(24, 0, 10, 0)).toBe(false)
    expect(isScheduleTimeRangeHmValid(9, 60, 10, 0)).toBe(false)
  })
})
