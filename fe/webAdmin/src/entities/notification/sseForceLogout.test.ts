/**
 * SSE force-logout thin 이벤트 파싱 · 클라이언트 매칭 테스트
 *
 * - `parseSseForceLogoutThinData`: eventName 검사 → inner record 파싱 → clientNo/clientType/reason 추출
 * - `isForceLogoutForThisClient`: clientType·clientNo 힌트로 이 탭 대상 여부 판별
 */
import {
  FORCE_LOGOUT_THIN_TYPE,
  type ForceLogoutContext,
  isForceLogoutForThisClient,
  parseSseForceLogoutThinData,
  type SseForceLogoutThinData,
} from './sseForceLogout'

// ─────────────────────────────────────────────
// parseSseForceLogoutThinData
// ─────────────────────────────────────────────

describe('parseSseForceLogoutThinData', () => {
  // ── 기본 거부 ──────────────────────────────

  it('eventName이 force-logout 아니면 null을 반환한다', () => {
    expect(parseSseForceLogoutThinData('{}', 'notification-arrived')).toBeNull()
    expect(parseSseForceLogoutThinData('{}', 'common-code-changed')).toBeNull()
    expect(parseSseForceLogoutThinData('{}', '')).toBeNull()
  })

  it('data가 빈 문자열이면 null (innerRecord 파싱 실패)', () => {
    expect(parseSseForceLogoutThinData('', FORCE_LOGOUT_THIN_TYPE)).toBeNull()
    expect(parseSseForceLogoutThinData('   ', FORCE_LOGOUT_THIN_TYPE)).toBeNull()
  })

  it('data가 null·undefined이면 null', () => {
    expect(parseSseForceLogoutThinData(null, FORCE_LOGOUT_THIN_TYPE)).toBeNull()
    expect(parseSseForceLogoutThinData(undefined, FORCE_LOGOUT_THIN_TYPE)).toBeNull()
  })

  it('data가 배열이면 null', () => {
    expect(parseSseForceLogoutThinData('[]', FORCE_LOGOUT_THIN_TYPE)).toBeNull()
  })

  // ── type 필드 검증 ──────────────────────────

  it('type 필드 없으면 정상 파싱된다 (eventName만으로 판별)', () => {
    const result = parseSseForceLogoutThinData('{}', FORCE_LOGOUT_THIN_TYPE)
    expect(result).toEqual({ type: FORCE_LOGOUT_THIN_TYPE })
  })

  it('type이 force-logout이면 정상 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ type: FORCE_LOGOUT_THIN_TYPE }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.type).toBe(FORCE_LOGOUT_THIN_TYPE)
  })

  it('type이 다른 값이면 null (type mismatch)', () => {
    expect(
      parseSseForceLogoutThinData(JSON.stringify({ type: 'other-event' }), FORCE_LOGOUT_THIN_TYPE)
    ).toBeNull()
  })

  // ── clientNo 파싱 ──────────────────────────

  it('clientNo 숫자는 그대로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientNo: 42 }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientNo).toBe(42)
  })

  it('clientNo null은 null로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientNo: null }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientNo).toBeNull()
  })

  it('clientNo 숫자 문자열도 number로 변환된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientNo: '7' }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientNo).toBe(7)
  })

  it('clientNo가 없으면 result에 clientNo 키가 없다', () => {
    const result = parseSseForceLogoutThinData('{}', FORCE_LOGOUT_THIN_TYPE)
    expect(result).not.toHaveProperty('clientNo')
  })

  // ── clientType 파싱 ────────────────────────

  it('clientType "web" 파싱', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientType: 'web' }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientType).toBe('web')
  })

  it('clientType "app" 파싱', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientType: 'app' }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientType).toBe('app')
  })

  it('clientType null은 null로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ clientType: null }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.clientType).toBeNull()
  })

  it('clientType 무효값이면 null 반환', () => {
    expect(
      parseSseForceLogoutThinData(JSON.stringify({ clientType: 'desktop' }), FORCE_LOGOUT_THIN_TYPE)
    ).toBeNull()
    expect(
      parseSseForceLogoutThinData(JSON.stringify({ clientType: 123 }), FORCE_LOGOUT_THIN_TYPE)
    ).toBeNull()
  })

  it('clientType 없으면 result에 clientType 키가 없다', () => {
    const result = parseSseForceLogoutThinData('{}', FORCE_LOGOUT_THIN_TYPE)
    expect(result).not.toHaveProperty('clientType')
  })

  // ── reason 파싱 (2026-04-24 추가) ──────────

  it('reason 문자열은 그대로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ reason: 'WEB_SINGLE_SESSION' }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.reason).toBe('WEB_SINGLE_SESSION')
  })

  it('reason null은 null로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ reason: null }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.reason).toBeNull()
  })

  it('reason이 숫자이면 null 반환 (타입 불일치)', () => {
    expect(
      parseSseForceLogoutThinData(JSON.stringify({ reason: 123 }), FORCE_LOGOUT_THIN_TYPE)
    ).toBeNull()
  })

  it('reason이 없으면 result에 reason 키가 없다', () => {
    const result = parseSseForceLogoutThinData('{}', FORCE_LOGOUT_THIN_TYPE)
    expect(result).not.toHaveProperty('reason')
  })

  // ── message 파싱 (2026-04-27 추가) ────────

  it('message 문자열은 그대로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ reason: 'LOGOUT', message: '로그아웃되었습니다.' }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.message).toBe('로그아웃되었습니다.')
  })

  it('message null은 null로 파싱된다', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ reason: 'LOGOUT', message: null }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result?.message).toBeNull()
  })

  it('message가 숫자이면 무시된다 (forward-compat — 이벤트 자체는 파싱 성공)', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({ reason: 'LOGOUT', message: 123 }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result).not.toBeNull()
    expect(result).not.toHaveProperty('message')
  })

  it('message가 없으면 result에 message 키가 없다', () => {
    const result = parseSseForceLogoutThinData('{}', FORCE_LOGOUT_THIN_TYPE)
    expect(result).not.toHaveProperty('message')
  })

  // ── 전체 필드 조합 ─────────────────────────

  it('모든 필드 포함 시 정상 파싱된다', () => {
    const payload = {
      type: FORCE_LOGOUT_THIN_TYPE,
      clientNo: 3,
      clientType: 'web',
      reason: 'WEB_SINGLE_SESSION',
      message: '다른 기기에서 로그인되어 자동으로 로그아웃되었습니다.',
    }
    expect(
      parseSseForceLogoutThinData(JSON.stringify(payload), FORCE_LOGOUT_THIN_TYPE)
    ).toEqual<SseForceLogoutThinData>({
      type: FORCE_LOGOUT_THIN_TYPE,
      clientNo: 3,
      clientType: 'web',
      reason: 'WEB_SINGLE_SESSION',
      message: '다른 기기에서 로그인되어 자동으로 로그아웃되었습니다.',
    })
  })

  // ── data.data 래퍼 형식 ────────────────────

  it('{ data: { ... } } 래퍼 형식도 파싱된다 (message 포함)', () => {
    const result = parseSseForceLogoutThinData(
      JSON.stringify({
        data: {
          type: FORCE_LOGOUT_THIN_TYPE,
          clientType: 'web',
          reason: 'WEB_SINGLE_SESSION',
          message: '다른 기기에서 로그인되어 자동으로 로그아웃되었습니다.',
        },
      }),
      FORCE_LOGOUT_THIN_TYPE
    )
    expect(result).toEqual({
      type: FORCE_LOGOUT_THIN_TYPE,
      clientType: 'web',
      reason: 'WEB_SINGLE_SESSION',
      message: '다른 기기에서 로그인되어 자동으로 로그아웃되었습니다.',
    })
  })
})

// ─────────────────────────────────────────────
// isForceLogoutForThisClient
// ─────────────────────────────────────────────

describe('isForceLogoutForThisClient', () => {
  const webCtx: ForceLogoutContext = { appPlatform: 'web', currentClientNo: 1 }
  const appCtx: ForceLogoutContext = { appPlatform: 'app', currentClientNo: 1 }

  const base: SseForceLogoutThinData = { type: FORCE_LOGOUT_THIN_TYPE }

  // ── clientType 필터 ────────────────────────

  it('clientType 없으면 모든 플랫폼에 해당한다', () => {
    expect(isForceLogoutForThisClient(base, webCtx)).toBe(true)
    expect(isForceLogoutForThisClient(base, appCtx)).toBe(true)
  })

  it('clientType "web" — 웹 클라이언트에만 해당한다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: 'web' }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(true)
    expect(isForceLogoutForThisClient(data, appCtx)).toBe(false)
  })

  it('clientType "app" — 앱 클라이언트에만 해당한다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: 'app' }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(false)
    expect(isForceLogoutForThisClient(data, appCtx)).toBe(true)
  })

  it('clientType null — 필터 없음, 모든 플랫폼에 해당한다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: null }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(true)
    expect(isForceLogoutForThisClient(data, appCtx)).toBe(true)
  })

  // ── clientNo 필터 ──────────────────────────

  it('clientNo가 currentClientNo와 다르면 해당 안 된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientNo: 2 }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(false)
  })

  it('clientNo가 currentClientNo와 같으면 해당된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientNo: 1 }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(true)
  })

  it('clientNo null이면 clientNo 조건 없이 해당된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientNo: null }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(true)
  })

  it('ctx.currentClientNo null이면 clientNo 조건 없이 해당된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientNo: 99 }
    expect(isForceLogoutForThisClient(data, { ...webCtx, currentClientNo: null })).toBe(true)
  })

  // ── clientType + clientNo 복합 ─────────────

  it('clientType 일치 + clientNo 일치 → 해당된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: 'web', clientNo: 1 }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(true)
  })

  it('clientType 일치 + clientNo 불일치 → 해당 안 된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: 'web', clientNo: 99 }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(false)
  })

  it('clientType 불일치 + clientNo 일치 → 해당 안 된다', () => {
    const data: SseForceLogoutThinData = { ...base, clientType: 'app', clientNo: 1 }
    expect(isForceLogoutForThisClient(data, webCtx)).toBe(false)
  })

  // ── reason은 매칭에 영향 없음 ──────────────

  it('reason 필드는 isForceLogoutForThisClient 판별에 영향을 주지 않는다', () => {
    const withReason: SseForceLogoutThinData = {
      ...base,
      clientType: 'web',
      reason: 'WEB_SINGLE_SESSION',
    }
    const withoutReason: SseForceLogoutThinData = { ...base, clientType: 'web' }
    expect(isForceLogoutForThisClient(withReason, webCtx)).toBe(
      isForceLogoutForThisClient(withoutReason, webCtx)
    )
  })
})
