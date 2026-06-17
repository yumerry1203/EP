/**
 * 알림/푸시 공용 랜딩 resolver
 *
 * 알림 유형별 "이동 목적지"를 appUser 라우트로 변환한다.
 * **인앱 알림·FCM 푸시·알림톡(앱 스킴)이 동일하게 사용**하는 알림 도메인 자산이다.
 *   - 인앱 알림: 응답 `link` 문자열 1개 → `resolveNotiLink(link)`
 *   - FCM 푸시 + 알림톡: 화면키 → `resolveNotiLanding(landingRoute, { eventId, scheduleId })`
 *
 * 모두 **bare 라우트 경로**를 반환받아, 탭 컨텍스트(appendTabFrom 등)는
 * 호출부가 부여한다(인앱='noti', 푸시/스킴=상황별).
 *
 * 정본(기획): `api-docs/01_docs/docs-plans/app-push-templates.md` "랜딩" 컬럼 +
 *   Figma 화면 스펙(0jeRDPYk2lGOm3Wq5MY5Pt — APP_HOME_0301_P 등)으로 화면키→라우트 확정.
 *
 * ──────────────────────────────────────────────────────────────────────────
 * 전송 규격 — **3채널(FCM 푸시·알림톡·인앱) 단일 스킴 URL 형식** (백엔드는 채널 불문 이 한 형식):
 *   moggoji://landing?route={화면키}&eventCode={행사코드}&scheduleCode={일정코드}
 *     route:        "APP_HOME_0301_P"  // 시트 화면키 (필수) — 목적지
 *     eventCode:    "..."              // 대상 행사 (행사 단위 알림) → /(app)/events/[id]
 *     scheduleCode: "..."              // 대상 일정 (옵션변경·체크인 등 일정 단위)
 *   - FCM 푸시: `data: { link: "moggoji://landing?route=.." }` → `navigateToLandingUrl(data.link)`
 *   - 알림톡 버튼: 위 URL → Expo Router Linking → `app/landing.tsx` → `navigateToLanding`
 *   - 인앱 알림: `getNotificationList.link` = 위 URL → `resolveNotiLink`(스킴 URL 파싱, 하위호환)
 *
 * 객실/교통(APPPU-025~030·AT-006·008·015·016·019·020)은 시트 기준 `APP_HOME_0201_P` + `&popup=ROOM|TRANSPORT`,
 * 옵션변경(APPPU-013)은 `APP_HOME_0201_P`, 옵션선택(AT-005)은 `APP_INV_03_POP` 로 확정(2026-06-12 디자인 대조).
 * ──────────────────────────────────────────────────────────────────────────
 */

/** 서버 landing_route 화면키 (app-push-design §8.4) */
export const NOTI_LANDING_KEY = {
  /** 행사 초대 응답 화면 (APPPU-001·002·003·004·007·008·009·010·011·012·024) */
  EVENT_INVITE_RESPONSE: 'APP_HOME_0301_P',
  /** 행사 상세 페이지 (APPPU-005·006·017·021·022·023) */
  EVENT_DETAIL: 'APP_HOME_0201_P',
  /** 행사 취소 (APPPU-015) */
  EVENT_CANCELLED: 'APP_HOME_0103_T',
  /** TODAY 옵션일정 (APPPU-014 취소 · 018 자동선택) */
  TODAY_OPTION: 'APP_TODAY_0103_P',
  /** TODAY 행사 시작 (APPPU-020) */
  TODAY_EVENT_START: 'APP_TODAY_010101_P',
  /** TODAY 체크인 팝업 (APPPU-019) */
  TODAY_CHECKIN_POPUP: 'APP_TODAY_010104_POP',
  /** 옵션일정 선택 화면 (AT-005) */
  OPTION_SELECT: 'APP_INV_03_POP',
} as const

/**
 * 랜딩 대상 식별자 (인앱 link 쿼리 / 푸시 data payload 공용).
 * `eventId`/`scheduleId` 슬롯에는 서버 `eventCode`/`scheduleCode` 문자열을 담는다(라우트 [id]가 코드 기반).
 */
export interface NotiLandingParams {
  eventId?: string
  scheduleId?: string
  optionScheduleNo?: string
  /** 진입 후 자동으로 열 팝업 — 행사상세의 ROOM(객실 바텀시트)·TRANSPORT(교통 페이지). 시트 "APP_HOME_0201_P > 객실/교통 팝업" */
  popup?: string
}

/**
 * 화면키 → appUser 라우트 빌더.
 * 확정된 라우트는 그대로, 미확정(⚠️)·미협의([TBD])는 @todo + 보수적 폴백.
 * 대상 식별자가 없으면(현 link 포맷 미확정) null → 호출부가 행사목록으로 폴백.
 *
 * 키 타입은 `Record<string>` — 조회는 untyped 서버 link/landingRoute 문자열로 하므로
 * (notiTypeMeta 의 NOTI_TYPE_SPECS 와 동일 사유) 좁은 키 유니온으로 묶지 않는다.
 */
const NOTI_LANDING_MAP: Record<string, (p: NotiLandingParams) => string | null> = {
  /**
   * 행사 상세 — Figma APP_HOME_0201_P. → /(app)/events/[id]
   * eventId(=eventCode) 없으면 null → 호출부가 행사목록 폴백.
   * eventId 는 푸시/딥링크 등 비신뢰 입력일 수 있어 `encodeURIComponent` 로 경로 segment 고정
   * (`../` 등 path traversal 차단 — 정상 코드는 영문/숫자라 무변).
   */
  [NOTI_LANDING_KEY.EVENT_DETAIL]: (p) =>
    p.eventId ? `/(app)/events/${encodeURIComponent(p.eventId)}` : null,

  /**
   * 행사 초대 응답 — Figma APP_HOME_0301_P = 행사 상세(참가 응답 카드). → /(app)/events/[id]
   * (대상 미상 시 행사 목록)
   */
  [NOTI_LANDING_KEY.EVENT_INVITE_RESPONSE]: (p) =>
    p.eventId ? `/(app)/events/${encodeURIComponent(p.eventId)}` : '/(app)/events',

  /**
   * 행사 취소 — Figma APP_HOME_0103_T = 행사 목록 "종료·취소" 탭. → /(app)/events (목록, eventId 불요)
   * @todo [TAB] 종료·취소 탭 자동 선택은 events 목록의 탭 파라미터 확정 후 (현재 기본 탭 진입).
   */
  [NOTI_LANDING_KEY.EVENT_CANCELLED]: () => '/(app)/events',

  /** 옵션일정 취소/자동선택 — Figma APP_TODAY_0103_P = TODAY 화면. → /(app)/today */
  [NOTI_LANDING_KEY.TODAY_OPTION]: () => '/(app)/today',

  /** 행사 시작 — Figma APP_TODAY_010101_P = TODAY 진행 행사 화면. → /(app)/today */
  [NOTI_LANDING_KEY.TODAY_EVENT_START]: () => '/(app)/today',

  /**
   * 체크인 — Figma APP_TODAY_010104_POP. 라우트는 TODAY, 모달 표시는 TODAY 진입 트리거(B)가 담당.
   * → /(app)/today
   */
  [NOTI_LANDING_KEY.TODAY_CHECKIN_POPUP]: () => '/(app)/today',

  /**
   * 옵션일정 선택 — 일정상세 > 옵션 세트 선택 화면(AT-005, APP_INV_03_POP).
   * → /(app)/events/[id]/schedule/[scheduleId]/option/[optionScheduleNo]
   * 세 식별자(eventId·scheduleId·optionScheduleNo) 모두 필요, 없으면 null.
   * 세 식별자 모두 푸시/딥링크 비신뢰 입력일 수 있어 `encodeURIComponent` 로 segment 고정
   * (EVENT_DETAIL 과 동일 — path traversal 차단. 정상 코드는 영문/숫자라 무변).
   */
  [NOTI_LANDING_KEY.OPTION_SELECT]: (p) =>
    p.eventId && p.scheduleId && p.optionScheduleNo
      ? `/(app)/events/${encodeURIComponent(p.eventId)}/schedule/${encodeURIComponent(p.scheduleId)}/option/${encodeURIComponent(p.optionScheduleNo)}`
      : null,
}

/**
 * 객실/교통 알림(APPPU-025~030 · AT-006·008·015·016·019·020)은 시트 기준 `APP_HOME_0201_P`(행사상세)로
 * 진입 후 팝업을 연다 — `&popup=ROOM`(객실 바텀시트) · `&popup=TRANSPORT`(교통 페이지 이동).
 * resolveNotiLanding 이 `params.popup` 을 라우트 쿼리로 append → `EventDetailPage` 가 읽어 자동 처리.
 */

/**
 * 랜딩 핵심 — 화면키 + 대상 식별자 → appUser 라우트.
 * 인앱·푸시·알림톡 공용 진입점. `params.popup` 있으면 라우트에 `?popup=..` append.
 *
 * @param key 서버 landing_route 화면키 (NOTI_LANDING_KEY)
 * @param params 대상 식별자 (eventId 등) + popup
 * @returns appUser 라우트 경로, 매핑 없으면 null
 */
export const resolveNotiLanding = (key: string, params: NotiLandingParams = {}): string | null => {
  const builder = NOTI_LANDING_MAP[key]
  if (!builder) return null
  const path = builder(params)
  if (path && params.popup) {
    return `${path}${path.includes('?') ? '&' : '?'}popup=${encodeURIComponent(params.popup)}`
  }
  return path
}

/**
 * "KEY?eventId=..&scheduleId=.." → { key, params }
 * 쿼리 없는 정적 키도 허용.
 *
 * 파싱은 `indexOf` 기준 — `split('?')`/`split('=')` 의 조용한 유실을 피한다:
 *   - 키/쿼리 경계는 **첫 `?`** 만 사용 (다중 `?` 에도 키가 정확)
 *   - 각 pair 의 키/값 경계는 **첫 `=`** 만 사용 (값에 `=` 포함돼도 보존)
 *   - `=` 없는 flag 파라미터는 무시
 */
const splitKeyAndParams = (raw: string): { key: string; params: NotiLandingParams } | null => {
  const qIdx = raw.indexOf('?')
  const key = qIdx === -1 ? raw : raw.slice(0, qIdx)
  const query = qIdx === -1 ? '' : raw.slice(qIdx + 1)
  const params: NotiLandingParams = {}
  for (const pair of query.split('&')) {
    const eqIdx = pair.indexOf('=')
    if (eqIdx === -1) continue // 값 없는 flag 파라미터 무시
    const k = pair.slice(0, eqIdx)
    const value = safeDecodeURIComponent(pair.slice(eqIdx + 1))
    if (value === null) return null
    // @todo [SERVER-LINK-FORMAT] 키 이름 확정 시 매핑 보정
    if (k === 'eventId' || k === 'eventNo' || k === 'eventCode') params.eventId = value
    else if (k === 'scheduleId' || k === 'scheduleNo') params.scheduleId = value
    else if (k === 'optionScheduleNo') params.optionScheduleNo = value
    else if (k === 'popup') params.popup = value
  }
  return { key, params }
}

const safeDecodeURIComponent = (value: string): string | null => {
  try {
    return decodeURIComponent(value)
  } catch {
    return null
  }
}

/**
 * 스킴 딥링크 URL(`moggoji://landing?route=KEY&eventCode=..&scheduleCode=..`) → { key, params }.
 * **푸시·알림톡과 동일한 단일 형식**을 인앱 link 도 수용하도록 한다.
 * scheme/host(`moggoji://landing`)는 무시하고 `route` 쿼리를 화면키로 쓴다.
 */
const parseSchemeUrl = (link: string): { key: string; params: NotiLandingParams } | null => {
  const qIdx = link.indexOf('?')
  if (qIdx === -1) return null
  const params: NotiLandingParams = {}
  let key: string | undefined
  for (const pair of link.slice(qIdx + 1).split('&')) {
    const eqIdx = pair.indexOf('=')
    if (eqIdx === -1) continue
    const k = pair.slice(0, eqIdx)
    const value = safeDecodeURIComponent(pair.slice(eqIdx + 1))
    if (value === null) return null
    if (k === 'route') key = value
    else if (k === 'eventCode' || k === 'eventId') params.eventId = value
    else if (k === 'scheduleCode' || k === 'scheduleId') params.scheduleId = value
    else if (k === 'optionScheduleNo') params.optionScheduleNo = value
    else if (k === 'popup') params.popup = value
  }
  return key ? { key, params } : null
}

/**
 * 인앱 알림 link 문자열 어댑터 → appUser 라우트.
 *
 * 3채널 단일 형식(스킴 URL)을 우선 수용하되, 레거시 화면키/절대경로도 하위호환 처리:
 *   - case (C) 스킴 URL: `moggoji://landing?route=KEY&eventCode=..` (푸시·알림톡과 동일)
 *   - case (B) 절대경로: `/(app)/...` passthrough
 *   - case (A) 레거시 화면키: `KEY?eventCode=..`
 *
 * @param link 서버 응답의 link 필드
 * @returns appUser 라우트 경로(앱 절대경로), 해석 불가 시 null (호출부가 행사목록 폴백)
 */
export const resolveNotiLink = (link: string | null | undefined): string | null => {
  if (!link) return null

  // case (C): 스킴 딥링크 URL(푸시·알림톡과 동일 형식) — `route` 쿼리가 화면키
  if (link.includes('://')) {
    const parsed = parseSchemeUrl(link)
    return parsed ? resolveNotiLanding(parsed.key, parsed.params) : null
  }

  // case (B): 완성된 앱 절대경로 — passthrough. 보안: '//'(프로토콜 상대 URL) 차단
  if (link.startsWith('/')) return link.startsWith('//') ? null : link

  // case (A): 레거시 화면키(+쿼리) → 공용 resolver
  const parsed = splitKeyAndParams(link)
  return parsed ? resolveNotiLanding(parsed.key, parsed.params) : null
}
