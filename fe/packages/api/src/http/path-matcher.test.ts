/**
 * isMatchedPath 단위 테스트
 *
 * 검증 범위:
 *  - '/'로 끝나는 path → prefix 매칭
 *  - 일반 path → segment 끝 매칭 (substring 과매칭 방지)
 *  - 쿼리스트링 포함 URL 처리
 */
import { isMatchedPath } from './path-matcher'

describe('isMatchedPath', () => {
  // ── prefix 매칭 ('/'로 끝나는 path) ─────────────────────────────────────

  it("'/'로 끝나는 path는 URL 어디에서든 매칭한다", () => {
    expect(isMatchedPath('/web/v1/signup/step1', ['signup/'])).toBe(true)
  })

  it("'/'로 끝나는 path가 URL에 없으면 false를 반환한다", () => {
    expect(isMatchedPath('/web/v1/login', ['signup/'])).toBe(false)
  })

  it('mobileAuth/ prefix가 URL에 포함되면 매칭한다', () => {
    expect(isMatchedPath('/web/v1/mobileAuth/sendOtp', ['mobileAuth/'])).toBe(true)
  })

  // ── segment 끝 매칭 (substring 과매칭 방지) ──────────────────────────────

  it("'login'은 URL 끝이 /login인 경우에만 매칭한다", () => {
    expect(isMatchedPath('/web/v1/login', ['login'])).toBe(true)
  })

  it("'login'이 중간 segment면 매칭하지 않는다 (과매칭 방지)", () => {
    expect(isMatchedPath('/web/v1/login/getUserContext', ['login'])).toBe(false)
  })

  it("쿼리스트링 앞 segment로 끝나면 매칭한다", () => {
    expect(isMatchedPath('/web/v1/login?redirect=true', ['login'])).toBe(true)
  })

  it('account/getFindId 전체 segment 매칭', () => {
    expect(isMatchedPath('/web/v1/account/getFindId', ['account/getFindId'])).toBe(true)
  })

  it('account/getFindId가 더 긴 경로에 있으면 미매칭', () => {
    expect(isMatchedPath('/web/v1/account/getFindId/verify', ['account/getFindId'])).toBe(false)
  })

  // ── 빈 배열 ──────────────────────────────────────────────────────────────

  it('paths가 빈 배열이면 항상 false를 반환한다', () => {
    expect(isMatchedPath('/web/v1/login', [])).toBe(false)
  })

  // ── 다중 path 목록 ────────────────────────────────────────────────────────

  it('여러 path 중 하나만 매칭해도 true를 반환한다', () => {
    expect(isMatchedPath('/web/v1/account/updateResetPassword', ['login', 'account/updateResetPassword'])).toBe(true)
  })
})

/**
 * @repo/api client.ts: `noGlobalRequestAbortPaths`(기본 'login')과 동일 규칙.
 * - 해당 URL은 `_authEpochAtSend` 미부착 + 전역 logout Abort 미합병
 */
describe('noGlobalRequestAbortPaths (client session-entry contract)', () => {
  const defaultNoAbort = ['login'] as const

  it("기본 'login'은 /web/v1/login 에 매칭된다", () => {
    expect(isMatchedPath('/web/v1/login', [...defaultNoAbort])).toBe(true)
  })
})
