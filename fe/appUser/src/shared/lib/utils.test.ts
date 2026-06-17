import { cn, formatDate } from './utils'

describe('cn', () => {
  it('단일 클래스', () => {
    expect(cn('px-4')).toBe('px-4')
  })

  it('여러 클래스 병합', () => {
    expect(cn('px-4', 'py-2')).toBe('px-4 py-2')
  })

  it('조건부 클래스', () => {
    expect(cn('px-4', false && 'hidden', 'py-2')).toBe('px-4 py-2')
    expect(cn('px-4', true && 'hidden', 'py-2')).toBe('px-4 hidden py-2')
  })

  it('중복 클래스 마지막 우선', () => {
    expect(cn('px-4', 'px-6')).toBe('px-6')
  })

  it('빈 입력', () => {
    expect(cn()).toBe('')
    expect(cn('')).toBe('')
  })
})

describe('formatDate', () => {
  it('기본 포맷 yyyy-MM-dd', () => {
    expect(formatDate('2026-03-15')).toBe('2026-03-15')
  })

  it('커스텀 포맷 MM/dd', () => {
    expect(formatDate('2026-03-15', 'MM/dd')).toBe('03/15')
  })

  it('시간 포함 포맷', () => {
    expect(formatDate('2026-03-15T14:30:00', 'yyyy-MM-dd HH:mm')).toBe('2026-03-15 14:30')
  })

  it('Date 객체 입력', () => {
    const date = new Date(2026, 2, 15)
    expect(formatDate(date, 'yyyy-MM-dd')).toBe('2026-03-15')
  })

  it('잘못된 날짜 → fallback 반환', () => {
    expect(formatDate('invalid-date')).toBe('')
    expect(formatDate('invalid-date', 'yyyy-MM-dd', '-')).toBe('-')
  })
})
