/**
 * singleSessionGrace — 조직 전환 직후 WEB_SINGLE_SESSION force-logout 유예 유틸
 * T-M2: 보안·세션 인접 순수 로직 단위 테스트 (P2-16)
 */
import {
  armWebSingleSessionGracePeriod,
  shouldIgnoreWebSingleSessionForceLogout,
  WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY,
} from './singleSessionGrace'

const KEY = WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY

beforeEach(() => {
  localStorage.clear()
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('armWebSingleSessionGracePeriod', () => {
  it('유예 키를 미래 타임스탬프로 설정', () => {
    jest.setSystemTime(1000)
    armWebSingleSessionGracePeriod(12_000)
    expect(localStorage.getItem(KEY)).toBe('13000')
  })

  it('기존 값이 더 크면 보존(연장하지 않음)', () => {
    jest.setSystemTime(1000)
    localStorage.setItem(KEY, '99999')
    armWebSingleSessionGracePeriod(12_000)
    expect(localStorage.getItem(KEY)).toBe('99999')
  })

  it('기존 값이 더 작으면 새 값으로 갱신', () => {
    jest.setSystemTime(1000)
    localStorage.setItem(KEY, '5000')
    armWebSingleSessionGracePeriod(12_000)
    expect(localStorage.getItem(KEY)).toBe('13000')
  })

  it('NaN 기존 값은 새 값으로 덮어씀', () => {
    jest.setSystemTime(1000)
    localStorage.setItem(KEY, 'not-a-number')
    armWebSingleSessionGracePeriod(12_000)
    expect(localStorage.getItem(KEY)).toBe('13000')
  })
})

describe('shouldIgnoreWebSingleSessionForceLogout', () => {
  it('유예 미설정이면 false', () => {
    expect(shouldIgnoreWebSingleSessionForceLogout()).toBe(false)
  })

  it('유예 기간 중이면 true', () => {
    jest.setSystemTime(1000)
    localStorage.setItem(KEY, '99999')
    expect(shouldIgnoreWebSingleSessionForceLogout()).toBe(true)
  })

  it('유예 만료 후이면 false + 키 삭제', () => {
    jest.setSystemTime(100_000)
    localStorage.setItem(KEY, '50000')
    expect(shouldIgnoreWebSingleSessionForceLogout()).toBe(false)
    expect(localStorage.getItem(KEY)).toBeNull()
  })

  it('NaN 값이면 false + 키 삭제', () => {
    localStorage.setItem(KEY, 'bad')
    expect(shouldIgnoreWebSingleSessionForceLogout()).toBe(false)
    expect(localStorage.getItem(KEY)).toBeNull()
  })
})
