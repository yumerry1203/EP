/**
 * errorUiCoalesce — 다탭 인증 에러 UI 중복 억제 check-and-mark
 * T-L1: 보안·세션 인접 순수 로직 단위 테스트 (P2-16)
 */
import { checkAndMarkAuthErrorUi } from './errorUiCoalesce'

const KEY = 'webadmin-auth-error-ui-ts'

beforeEach(() => {
  localStorage.clear()
  jest.useFakeTimers()
})

afterEach(() => {
  jest.useRealTimers()
})

describe('checkAndMarkAuthErrorUi', () => {
  it('최초 호출은 false (이 탭이 처리)', () => {
    const NOW = Date.now() + 100_000  // 충분히 미래 — last=0 과 차이 > 3500ms 보장
    jest.setSystemTime(NOW)
    expect(checkAndMarkAuthErrorUi()).toBe(false)
    expect(localStorage.getItem(KEY)).toBe(String(NOW))
  })

  it('윈도우(3500ms) 안에 재호출하면 true (억제)', () => {
    const BASE = Date.now() + 100_000
    jest.setSystemTime(BASE)
    checkAndMarkAuthErrorUi() // 첫 호출, 타임스탬프 설정
    jest.setSystemTime(BASE + 2000)  // 2000ms 경과, 윈도우 내
    expect(checkAndMarkAuthErrorUi()).toBe(true)
  })

  it('윈도우(3500ms) 경과 후 재호출하면 false (새 처리)', () => {
    const BASE = Date.now() + 100_000
    jest.setSystemTime(BASE)
    checkAndMarkAuthErrorUi()
    jest.setSystemTime(BASE + 4000)  // 4000ms 경과, 윈도우 밖
    expect(checkAndMarkAuthErrorUi()).toBe(false)
    expect(localStorage.getItem(KEY)).toBe(String(BASE + 4000))
  })

  it('다른 탭이 방금 설정한 값이 있으면 true (억제)', () => {
    const BASE = Date.now() + 100_000
    jest.setSystemTime(BASE)
    localStorage.setItem(KEY, String(BASE - 1000)) // 다른 탭이 1초 전 설정
    expect(checkAndMarkAuthErrorUi()).toBe(true)
  })
})
