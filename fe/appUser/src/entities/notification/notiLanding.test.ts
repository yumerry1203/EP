import { resolveNotiLanding, resolveNotiLink } from './notiLanding'

describe('resolveNotiLink (인앱 link 문자열 어댑터)', () => {
  it('null/undefined/빈 문자열은 null 반환', () => {
    expect(resolveNotiLink(null)).toBeNull()
    expect(resolveNotiLink(undefined)).toBeNull()
    expect(resolveNotiLink('')).toBeNull()
  })

  it('앱 내 절대 경로(/로 시작)는 그대로 반환', () => {
    expect(resolveNotiLink('/events/EVT123')).toBe('/events/EVT123')
    expect(resolveNotiLink('/(app)/events/EVT123/schedule')).toBe('/(app)/events/EVT123/schedule')
    expect(resolveNotiLink('/')).toBe('/')
  })

  it('외부 URL(http·https)은 null 반환 (보안)', () => {
    expect(resolveNotiLink('https://example.com')).toBeNull()
    expect(resolveNotiLink('http://example.com')).toBeNull()
  })

  it('상대 경로는 null 반환', () => {
    expect(resolveNotiLink('events/EVT123')).toBeNull()
    expect(resolveNotiLink('./events')).toBeNull()
  })

  it('다른 스킴(mailto, tel, javascript)은 null 반환', () => {
    expect(resolveNotiLink('mailto:test@example.com')).toBeNull()
    expect(resolveNotiLink('tel:01012345678')).toBeNull()
    expect(resolveNotiLink('javascript:alert(1)')).toBeNull()
  })

  it('"//"로 시작하는 프로토콜 상대 URL 은 null 반환 (외부 호스트)', () => {
    expect(resolveNotiLink('//evil.com/path')).toBeNull()
    expect(resolveNotiLink('//')).toBeNull()
  })

  // ── 화면키 스킴 (case A) — landing_route 해석 ────────────────────
  // @todo [SERVER-LINK-FORMAT] 서버 link 실제 포맷 확정 시 쿼리 키 이름 등 보정
  it('행사 상세 화면키 + eventId → 행사 상세 라우트', () => {
    expect(resolveNotiLink('APP_HOME_0201_P?eventId=EVT123')).toBe('/(app)/events/EVT123')
  })

  it('행사 상세 화면키인데 eventId 없으면 null (대상 미상)', () => {
    expect(resolveNotiLink('APP_HOME_0201_P')).toBeNull()
  })

  it('초대 응답 화면키(APP_HOME_0301_P) — 행사 상세, 대상 없으면 행사 목록', () => {
    expect(resolveNotiLink('APP_HOME_0301_P?eventId=EVT9')).toBe('/(app)/events/EVT9')
    expect(resolveNotiLink('APP_HOME_0301_P')).toBe('/(app)/events')
  })

  it('행사 취소 화면키(APP_HOME_0103_T) — eventId 무관하게 행사 목록(종료·취소 탭)', () => {
    expect(resolveNotiLink('APP_HOME_0103_T?eventId=EVT5')).toBe('/(app)/events')
    expect(resolveNotiLink('APP_HOME_0103_T')).toBe('/(app)/events')
  })

  it('TODAY 화면키 → TODAY 홈 (옵션·행사시작·체크인팝업)', () => {
    expect(resolveNotiLink('APP_TODAY_0103_P')).toBe('/(app)/today')
    expect(resolveNotiLink('APP_TODAY_010101_P')).toBe('/(app)/today')
    expect(resolveNotiLink('APP_TODAY_010104_POP')).toBe('/(app)/today')
  })

  it('매핑에 없는 화면키는 null 반환', () => {
    expect(resolveNotiLink('APP_UNKNOWN_9999_X')).toBeNull()
  })

  it('깨진 쿼리 인코딩은 throw 하지 않고 null 반환', () => {
    expect(resolveNotiLink('APP_HOME_0201_P?eventId=%')).toBeNull()
  })

  it('값에 "=" 가 포함돼도 보존 (첫 "=" 만 키/값 경계, path segment 는 encodeURIComponent)', () => {
    // 파서는 eventId 값 "EV=99" 로 보존하고, 경로 segment 는 인코딩됨(= → %3D; 라우터가 다시 EV=99 로 디코딩)
    expect(resolveNotiLink('APP_HOME_0201_P?eventId=EV=99')).toBe('/(app)/events/EV%3D99')
  })

  it('"=" 없는 flag 파라미터는 무시 → eventId 없음 → null', () => {
    expect(resolveNotiLink('APP_HOME_0201_P?eventId')).toBeNull()
  })

  it('다중 "?" 에도 키는 첫 "?" 기준으로 정확히 분리', () => {
    // 키는 'APP_HOME_0201_P' 로 정확히 잘리고 매핑됨 (eventId 는 첫 쿼리에서 추출)
    expect(resolveNotiLink('APP_HOME_0201_P?eventId=EVT7&x=1')).toBe('/(app)/events/EVT7')
  })
})

describe('resolveNotiLink — 스킴 URL (case C, 3채널 단일 형식)', () => {
  it('moggoji://landing?route=KEY&eventCode=.. → 행사 상세', () => {
    expect(resolveNotiLink('moggoji://landing?route=APP_HOME_0201_P&eventCode=EVT123')).toBe(
      '/(app)/events/EVT123'
    )
  })

  it('초대응답(APP_HOME_0301_P) — 대상 있으면 상세, 없으면 목록', () => {
    expect(resolveNotiLink('moggoji://landing?route=APP_HOME_0301_P&eventCode=EVT9')).toBe(
      '/(app)/events/EVT9'
    )
    expect(resolveNotiLink('moggoji://landing?route=APP_HOME_0301_P')).toBe('/(app)/events')
  })

  it('체크인 스킴 URL → TODAY (scheduleCode 는 모달 트리거가 사용)', () => {
    expect(resolveNotiLink('moggoji://landing?route=APP_TODAY_010104_POP&scheduleCode=S001')).toBe(
      '/(app)/today'
    )
  })

  it('route 쿼리 없으면 null (행사목록 폴백)', () => {
    expect(resolveNotiLink('moggoji://landing')).toBeNull()
    expect(resolveNotiLink('moggoji://landing?eventCode=EVT')).toBeNull()
  })

  it('eventCode 없는 EVENT_DETAIL 스킴 URL → null', () => {
    expect(resolveNotiLink('moggoji://landing?route=APP_HOME_0201_P')).toBeNull()
  })
})

describe('resolveNotiLanding (인앱·푸시 공용 핵심 — key + params)', () => {
  it('FCM 푸시 payload 형태 — landingRoute 키 + 분리된 eventId', () => {
    // 푸시 탭 핸들러: data = { landingRoute: 'APP_HOME_0201_P', eventId: 'EVT77' }
    expect(resolveNotiLanding('APP_HOME_0201_P', { eventId: 'EVT77' })).toBe('/(app)/events/EVT77')
  })

  it('params 없이 정적 라우트 키', () => {
    expect(resolveNotiLanding('APP_TODAY_0103_P')).toBe('/(app)/today')
    expect(resolveNotiLanding('APP_HOME_0301_P')).toBe('/(app)/events')
  })

  it('FCM payload — landingRoute + eventCode 매핑 (eventId 슬롯에 eventCode 값)', () => {
    expect(resolveNotiLanding('APP_HOME_0301_P', { eventId: 'EVT3' })).toBe('/(app)/events/EVT3')
    expect(resolveNotiLanding('APP_TODAY_010101_P')).toBe('/(app)/today')
    expect(resolveNotiLanding('APP_HOME_0103_T', { eventId: 'EVT9' })).toBe('/(app)/events')
  })

  it('매핑 없는 키는 null', () => {
    expect(resolveNotiLanding('NOPE')).toBeNull()
  })
})

describe('resolveNotiLanding — popup 파라미터(객실/교통) · 옵션선택', () => {
  it('popup=ROOM → 행사상세 라우트에 ?popup=ROOM append', () => {
    expect(resolveNotiLanding('APP_HOME_0201_P', { eventId: 'EVT1', popup: 'ROOM' })).toBe(
      '/(app)/events/EVT1?popup=ROOM'
    )
  })

  it('popup=TRANSPORT append', () => {
    expect(resolveNotiLanding('APP_HOME_0201_P', { eventId: 'EVT1', popup: 'TRANSPORT' })).toBe(
      '/(app)/events/EVT1?popup=TRANSPORT'
    )
  })

  it('대상(eventId) 없어 라우트가 null이면 popup 무시', () => {
    expect(resolveNotiLanding('APP_HOME_0201_P', { popup: 'ROOM' })).toBeNull()
  })

  it('옵션선택(APP_INV_03_POP) — 3개 식별자 모두 있으면 옵션 라우트', () => {
    expect(
      resolveNotiLanding('APP_INV_03_POP', {
        eventId: 'EVT1',
        scheduleId: 'S1',
        optionScheduleNo: '290',
      })
    ).toBe('/(app)/events/EVT1/schedule/S1/option/290')
  })

  it('옵션선택 — 식별자 누락 시 null', () => {
    expect(resolveNotiLanding('APP_INV_03_POP', { eventId: 'EVT1', scheduleId: 'S1' })).toBeNull()
  })
})

describe('resolveNotiLink — 스킴 URL popup · 옵션선택', () => {
  it('popup 쿼리를 라우트에 반영', () => {
    expect(
      resolveNotiLink('moggoji://landing?route=APP_HOME_0201_P&eventCode=EVT1&popup=ROOM')
    ).toBe('/(app)/events/EVT1?popup=ROOM')
  })

  it('옵션선택 스킴 URL → 옵션 라우트', () => {
    expect(
      resolveNotiLink(
        'moggoji://landing?route=APP_INV_03_POP&eventCode=EVT1&scheduleCode=S1&optionScheduleNo=290'
      )
    ).toBe('/(app)/events/EVT1/schedule/S1/option/290')
  })
})
