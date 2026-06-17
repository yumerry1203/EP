import type { DayItem } from './generateDays'
import { generateDays } from './generateDays'

describe('generateDays', () => {
  // 2026-04-15 (수요일) 기준
  const anchor = new Date(2026, 3, 15) // month is 0-indexed

  describe('기본 파라미터 (before=7, after=14)', () => {
    let days: DayItem[]

    beforeAll(() => {
      days = generateDays(anchor)
    })

    it('총 22일 생성 (7 + 1 + 14)', () => {
      expect(days).toHaveLength(22)
    })

    it('첫 날짜는 anchor - 7일', () => {
      expect(days[0].full.getDate()).toBe(8) // 4/8
      expect(days[0].date).toBe('8')
    })

    it('anchor 날짜가 8번째 (index 7)', () => {
      expect(days[7].full.getDate()).toBe(15)
      expect(days[7].date).toBe('15')
    })

    it('마지막 날짜는 anchor + 14일', () => {
      const last = days[days.length - 1]
      expect(last.full.getDate()).toBe(29) // 4/29
      expect(last.date).toBe('29')
    })
  })

  describe('요일 (KO_DAYS)', () => {
    it('한국어 요일을 반환한다', () => {
      const days = generateDays(anchor, 0, 6)

      // 2026-04-15 = 수
      expect(days[0].day).toBe('수')
      expect(days[1].day).toBe('목')
      expect(days[2].day).toBe('금')
      expect(days[3].day).toBe('토')
      expect(days[4].day).toBe('일')
      expect(days[5].day).toBe('월')
      expect(days[6].day).toBe('화')
    })
  })

  describe('커스텀 범위', () => {
    it('before=0, after=0이면 anchor 하루만 반환', () => {
      const days = generateDays(anchor, 0, 0)
      expect(days).toHaveLength(1)
      expect(days[0].full.getDate()).toBe(15)
    })

    it('before=3, after=3이면 7일 반환', () => {
      const days = generateDays(anchor, 3, 3)
      expect(days).toHaveLength(7)
    })
  })

  describe('월 경계', () => {
    it('월말을 넘어가도 정상 동작한다', () => {
      const monthEnd = new Date(2026, 3, 28) // 4/28
      const days = generateDays(monthEnd, 0, 5)

      expect(days[0].date).toBe('28')
      expect(days[1].date).toBe('29')
      expect(days[2].date).toBe('30')
      expect(days[3].date).toBe('1') // 5/1
      expect(days[3].full.getMonth()).toBe(4) // May
    })
  })

  describe('DayItem 구조', () => {
    it('date는 문자열, day는 한국어 요일, full은 Date 객체', () => {
      const days = generateDays(anchor, 0, 0)
      const item = days[0]

      expect(typeof item.date).toBe('string')
      expect(typeof item.day).toBe('string')
      expect(item.full).toBeInstanceOf(Date)
    })
  })
})
