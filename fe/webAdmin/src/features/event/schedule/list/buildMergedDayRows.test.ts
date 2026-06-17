/**
 * 일자 단위 일정+옵션세트 병합 정렬 테스트
 *
 * 정렬 규칙:
 * 1. startDatetime(YYYYMMDDHHmm) 문자열 비교
 * 2. 동일 시각이면 schedule.eventScheduleNo / optionSet.optionScheduleNo 오름차순
 * 3. schedule._rawItem.startDatetime이 없으면 '999999999999'(끝)
 */
import type {
  EventOptionScheduleSetListItem,
  ScheduleListItem,
} from '@repo/api/schedule'

import { buildMergedDayRows } from '@/features/event/schedule/list/buildMergedDayRows'
import type { Schedule } from '@/features/event/schedule/types'

const buildScheduleRaw = (overrides: Partial<ScheduleListItem> = {}): ScheduleListItem => ({
  eventScheduleNo: 1,
  eventScheduleCode: 'SCH001',
  eventDate: '20260601',
  startDatetime: '202606010900',
  endDatetime: '202606011000',
  scheduleType: 'MV',
  scheduleName: '입장',
  allParticipantYn: 'Y',
  participantCount: 0,
  cancelYn: 'N',
  ...overrides,
})

const buildSchedule = (
  rawOverrides: Partial<ScheduleListItem> = {},
  scheduleOverrides: Partial<Schedule> = {},
): Schedule => ({
  id: `sch-${rawOverrides.eventScheduleNo ?? 1}`,
  title: '일정',
  destination: '장소',
  participantsCount: 0,
  _rawItem: buildScheduleRaw(rawOverrides),
  ...scheduleOverrides,
})

const buildOptionSet = (
  overrides: Partial<EventOptionScheduleSetListItem> = {},
): EventOptionScheduleSetListItem => ({
  optionScheduleNo: 100,
  optionScheduleCode: 'OPT100',
  optionScheduleName: '옵션 세트',
  eventDate: '20260601',
  startDatetime: '202606011000',
  endDatetime: '202606011200',
  allTargetYn: 'N',
  registrationDeadlineDate: '20260530',
  targetRegisteredCount: 0,
  targetDisplayText: '',
  selectionCount: 1,
  activeItemCount: 1,
  requiresTargetRegistrationYn: 'N',
  requiresAutoAssignConfigYn: 'N',
  requiresCapacityWarningYn: 'N',
  itemList: [],
  ...overrides,
})

describe('buildMergedDayRows', () => {
  it('빈 입력 두 개 → 빈 배열', () => {
    expect(buildMergedDayRows([], [])).toEqual([])
  })

  it('일정만 있으면 schedule 행만 반환한다', () => {
    const rows = buildMergedDayRows([buildSchedule()], [])
    expect(rows).toHaveLength(1)
    expect(rows[0].kind).toBe('schedule')
  })

  it('옵션세트만 있으면 optionSet 행만 반환한다', () => {
    const rows = buildMergedDayRows([], [buildOptionSet()])
    expect(rows).toHaveLength(1)
    expect(rows[0].kind).toBe('optionSet')
  })

  it('startDatetime 오름차순으로 정렬한다', () => {
    const early = buildSchedule({ eventScheduleNo: 1, startDatetime: '202606010900' })
    const late = buildSchedule({ eventScheduleNo: 2, startDatetime: '202606011500' })
    // 입력 순서를 일부러 뒤섞음
    const rows = buildMergedDayRows([late, early], [])
    expect(rows[0].sortKey).toBe('202606010900')
    expect(rows[1].sortKey).toBe('202606011500')
  })

  it('schedule과 optionSet을 시각순으로 인터리브한다', () => {
    const sch1 = buildSchedule({ eventScheduleNo: 1, startDatetime: '202606010900' })
    const sch2 = buildSchedule({ eventScheduleNo: 2, startDatetime: '202606011300' })
    const opt = buildOptionSet({ optionScheduleNo: 50, startDatetime: '202606011100' })
    const rows = buildMergedDayRows([sch1, sch2], [opt])
    expect(rows.map((r) => r.kind)).toEqual(['schedule', 'optionSet', 'schedule'])
  })

  it('동일 시각이면 secondary key(no) 오름차순으로 결정한다', () => {
    const a = buildSchedule({ eventScheduleNo: 5, startDatetime: '202606011000' })
    const b = buildSchedule({ eventScheduleNo: 2, startDatetime: '202606011000' })
    const rows = buildMergedDayRows([a, b], [])
    const firstNo = (rows[0].kind === 'schedule' && rows[0].schedule._rawItem?.eventScheduleNo) || 0
    expect(firstNo).toBe(2)
  })

  it('schedule(no=10)와 optionSet(no=5) 동시각이면 둘 다 secondary로 비교 (혼합 정렬)', () => {
    const sch = buildSchedule({ eventScheduleNo: 10, startDatetime: '202606011000' })
    const opt = buildOptionSet({ optionScheduleNo: 5, startDatetime: '202606011000' })
    const rows = buildMergedDayRows([sch], [opt])
    // optionSet의 no=5 < schedule의 no=10 → optionSet이 먼저
    expect(rows[0].kind).toBe('optionSet')
    expect(rows[1].kind).toBe('schedule')
  })

  it('schedule._rawItem이 없으면 sortKey="999999999999"로 마지막에 배치된다', () => {
    const noRaw: Schedule = {
      id: 'no-raw',
      title: 'no-raw',
      destination: '',
      participantsCount: 0,
    }
    const normal = buildSchedule({ startDatetime: '202606010900' })
    const rows = buildMergedDayRows([noRaw, normal], [])
    expect(rows[0].kind).toBe('schedule')
    expect(rows[1].kind).toBe('schedule')
    if (rows[0].kind !== 'schedule' || rows[1].kind !== 'schedule') {
      throw new Error('두 행 모두 schedule이어야 한다')
    }
    expect(rows[0].schedule).toBe(normal)
    expect(rows[1].schedule).toBe(noRaw)
    expect(rows[1].sortKey).toBe('999999999999')
  })
})
