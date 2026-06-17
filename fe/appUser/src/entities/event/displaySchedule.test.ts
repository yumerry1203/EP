import { type DisplaySchedule, mapScheduleForDisplay } from '@/entities/event/displaySchedule'
import type { ScheduleItem } from '@/entities/event/types'

const makeItem = (overrides: Partial<ScheduleItem> = {}): ScheduleItem =>
  ({
    id: 'SCH-001',
    eventScheduleNo: 1,
    title: '일정',
    startTime: '09:00',
    endTime: '10:00',
    type: 'etc',
    location: '',
    departure: '',
    destination: '',
    peopleNum: 0,
    isCancel: false,
    adminNoti: '',
    eventNoti: '',
    mapNoti: '',
    optionNum: 0,
    checkInNum: 0,
    ...overrides,
  } as ScheduleItem)

describe('mapScheduleForDisplay', () => {
  it('undefined 입력 → 빈 배열 반환', () => {
    expect(mapScheduleForDisplay(undefined)).toEqual([])
  })

  it('빈 배열 입력 → 빈 배열 반환', () => {
    expect(mapScheduleForDisplay([])).toEqual([])
  })

  it('정상 항목만 → displayIndex 1부터 순차 증가', () => {
    const items = [
      makeItem({ id: 'S1' }),
      makeItem({ id: 'S2' }),
      makeItem({ id: 'S3' }),
    ]
    const result = mapScheduleForDisplay(items)
    expect(result[0].displayIndex).toBe(1)
    expect(result[1].displayIndex).toBe(2)
    expect(result[2].displayIndex).toBe(3)
  })

  it('취소 항목(isCancel: true) → displayIndex: null, 카운터 증가하지 않음', () => {
    const items = [makeItem({ id: 'S1', isCancel: true })]
    const result = mapScheduleForDisplay(items)
    expect(result[0].displayIndex).toBeNull()
  })

  it('취소 항목이 카운터를 소비하지 않음 — 정상→취소→정상 순서', () => {
    const items = [
      makeItem({ id: 'S1', isCancel: false }),
      makeItem({ id: 'S2', isCancel: true }),
      makeItem({ id: 'S3', isCancel: false }),
    ]
    const result = mapScheduleForDisplay(items)
    expect(result[0].displayIndex).toBe(1)
    expect(result[1].displayIndex).toBeNull()
    expect(result[2].displayIndex).toBe(2) // 취소를 건너뛰고 2
  })

  it('혼합: 정상→취소→정상→정상→취소 → [1, null, 2, 3, null]', () => {
    const items = [
      makeItem({ id: 'S1', isCancel: false }),
      makeItem({ id: 'S2', isCancel: true }),
      makeItem({ id: 'S3', isCancel: false }),
      makeItem({ id: 'S4', isCancel: false }),
      makeItem({ id: 'S5', isCancel: true }),
    ]
    const result = mapScheduleForDisplay(items)
    const indices = result.map((r: DisplaySchedule) => r.displayIndex)
    expect(indices).toEqual([1, null, 2, 3, null])
  })

  it('원본 ScheduleItem 필드가 그대로 전달됨', () => {
    const item = makeItem({ id: 'SCH-999', title: '식사', type: 'meal', isCancel: false })
    const result = mapScheduleForDisplay([item])
    expect(result[0].id).toBe('SCH-999')
    expect(result[0].title).toBe('식사')
    expect(result[0].type).toBe('meal')
  })

  it('모두 취소 항목이면 displayIndex 전부 null', () => {
    const items = [
      makeItem({ id: 'S1', isCancel: true }),
      makeItem({ id: 'S2', isCancel: true }),
    ]
    const result = mapScheduleForDisplay(items)
    expect(result[0].displayIndex).toBeNull()
    expect(result[1].displayIndex).toBeNull()
  })
})
