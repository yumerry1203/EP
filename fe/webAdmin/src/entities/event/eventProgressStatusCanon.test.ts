/**
 * 행사 진행 상태 canon 매핑 테스트
 */
import {
  EVENT_PROGRESS_BADGE,
  EVENT_PROGRESS_STATUS_CODES,
  eventProgressStatusFromCommonCodeItem,
  getEventProgressBadgeVariant,
  normalizeEventProgressStatus,
} from './eventProgressStatusCanon'

describe('normalizeEventProgressStatus', () => {
  it('표준 코드(P/IP/C/X)를 그대로 반환한다', () => {
    expect(normalizeEventProgressStatus('P')).toBe('P')
    expect(normalizeEventProgressStatus('IP')).toBe('IP')
    expect(normalizeEventProgressStatus('C')).toBe('C')
    expect(normalizeEventProgressStatus('X')).toBe('X')
  })

  it('소문자/대소문자 혼합도 대문자로 정규화한다', () => {
    expect(normalizeEventProgressStatus('p')).toBe('P')
    expect(normalizeEventProgressStatus('ip')).toBe('IP')
    expect(normalizeEventProgressStatus('Ip')).toBe('IP')
  })

  it('null/undefined는 undefined를 반환한다', () => {
    expect(normalizeEventProgressStatus(null)).toBeUndefined()
    expect(normalizeEventProgressStatus(undefined)).toBeUndefined()
  })

  it('알 수 없는 값은 undefined를 반환한다', () => {
    expect(normalizeEventProgressStatus('UNKNOWN')).toBeUndefined()
    expect(normalizeEventProgressStatus('')).toBeUndefined()
    expect(normalizeEventProgressStatus('123')).toBeUndefined()
  })
})

describe('eventProgressStatusFromCommonCodeItem', () => {
  it('codeId가 표준 코드면 그 값을 사용한다', () => {
    expect(eventProgressStatusFromCommonCodeItem({ codeId: 'IP' })).toBe('IP')
  })

  it('codeId가 비표준이면 codeNickname을 fallback으로 사용한다', () => {
    expect(
      eventProgressStatusFromCommonCodeItem({ codeId: 'WAITING', codeNickname: 'P' }),
    ).toBe('P')
  })

  it('둘 다 비표준이면 undefined', () => {
    expect(
      eventProgressStatusFromCommonCodeItem({ codeId: 'X1', codeNickname: 'X2' }),
    ).toBeUndefined()
  })

  it('codeNickname이 null이고 codeId가 비표준이면 undefined', () => {
    expect(
      eventProgressStatusFromCommonCodeItem({ codeId: 'WAITING', codeNickname: null }),
    ).toBeUndefined()
  })
})

describe('getEventProgressBadgeVariant', () => {
  it('표준 코드별 BadgeVariant를 반환한다', () => {
    expect(getEventProgressBadgeVariant('P')).toBe('greenBorder')
    expect(getEventProgressBadgeVariant('IP')).toBe('greenLight')
    expect(getEventProgressBadgeVariant('C')).toBe('disabled')
    expect(getEventProgressBadgeVariant('X')).toBe('disabled')
  })

  it('알 수 없는 코드는 disabled를 반환한다', () => {
    expect(getEventProgressBadgeVariant('UNKNOWN')).toBe('disabled')
    expect(getEventProgressBadgeVariant('')).toBe('disabled')
  })
})

describe('상수 무결성', () => {
  it('EVENT_PROGRESS_BADGE는 모든 표준 코드를 다룬다', () => {
    for (const code of EVENT_PROGRESS_STATUS_CODES) {
      expect(EVENT_PROGRESS_BADGE[code]).toBeDefined()
    }
  })
})
