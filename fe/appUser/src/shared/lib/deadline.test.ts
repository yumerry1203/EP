/**
 * isDeadlinePassed 테스트
 *
 * 서버 규칙: 마감일 당일까지 허용, 다음날 00:00 부터 차단.
 * 커버 시나리오:
 * 1. 당일(마감일 = 오늘) → false (허용)
 * 2. 내일(마감일 = 내일) → false (허용)
 * 3. 어제(마감일 = 어제) → true (차단)
 * 4. 빈 문자열 → false (차단 안 함)
 * 5. 형식 오류(잘못된 날짜 문자열) → false (차단 안 함)
 * 6. 존재하지 않는 날짜(예: 2월 30일) → false (차단 안 함)
 */

import { isDeadlinePassed } from './deadline'

describe('isDeadlinePassed', () => {
  it('마감일이 오늘이면 false (당일 허용)', () => {
    const today = new Date(2026, 5, 15) // 2026-06-15
    expect(isDeadlinePassed('20260615', today)).toBe(false)
  })

  it('마감일이 내일이면 false (허용)', () => {
    const today = new Date(2026, 5, 15)
    expect(isDeadlinePassed('20260616', today)).toBe(false)
  })

  it('마감일이 어제이면 true (차단)', () => {
    const today = new Date(2026, 5, 15)
    expect(isDeadlinePassed('20260614', today)).toBe(true)
  })

  it('오늘 자정 직후(00:00:00)에도 당일이면 false', () => {
    const midnight = new Date(2026, 5, 15, 0, 0, 0)
    expect(isDeadlinePassed('20260615', midnight)).toBe(false)
  })

  it('오늘 자정 직후(00:00:00)에 어제 마감이면 true', () => {
    const midnight = new Date(2026, 5, 15, 0, 0, 0)
    expect(isDeadlinePassed('20260614', midnight)).toBe(true)
  })

  it('빈 문자열 → false (차단 안 함)', () => {
    expect(isDeadlinePassed('')).toBe(false)
  })

  it('형식 오류(8자리 아님) → false (차단 안 함)', () => {
    expect(isDeadlinePassed('2026-06-14')).toBe(false)
    expect(isDeadlinePassed('20260')).toBe(false)
    expect(isDeadlinePassed('2026061499')).toBe(false)
  })

  it('존재하지 않는 날짜(2월 30일) → false (차단 안 함)', () => {
    expect(isDeadlinePassed('20260230')).toBe(false)
  })

  it('연말·연초 경계: 다음 해 1월 1일이 마감이면 12월 31일에는 false', () => {
    const dec31 = new Date(2025, 11, 31)
    expect(isDeadlinePassed('20260101', dec31)).toBe(false)
  })

  it('연말·연초 경계: 전년 12월 31일이 마감이면 새해 1월 1일에는 true', () => {
    const jan1 = new Date(2026, 0, 1)
    expect(isDeadlinePassed('20251231', jan1)).toBe(true)
  })
})
