import { type Href, router } from 'expo-router'

/**
 * 동적 경로를 Href 타입으로 변환
 * - expo-router의 Href는 리터럴 유니온이라 템플릿 리터럴과 호환되지 않음
 * - as any 대신 이 유틸을 사용해 타입 안전성 유지
 */
export const toHref = (path: string): Href => path as Href

/** Tabs 경로 이름과 동일 — 행사 스택 진입 탭 표시 (?from=…) */
export const TAB_FROM_VALUES = ['noti', 'today', 'events', 'myinfo'] as const
export type TabFromParam = (typeof TAB_FROM_VALUES)[number]

/** `(app)` 하위 진입 후 `router.canGoBack()` 이 false일 때 복귀할 탭 */
const TAB_FALLBACK_HREF: Record<TabFromParam, string> = {
  noti: '/(app)/noti',
  today: '/(app)/today',
  events: '/(app)/events',
  myinfo: '/(app)/myinfo',
}

export const firstRouteParam = (v?: string | string[]): string | undefined =>
  Array.isArray(v) ? v[0] : v

export const isTabFromParam = (value: unknown): value is TabFromParam =>
  typeof value === 'string' && (TAB_FROM_VALUES as readonly string[]).includes(value)

/** 경로에 `?from=` 붙임(이미 쿼리 있으면 &). 알 수 없으면 원본 반환 */
export const appendTabFrom = (pathname: string, from?: string | string[]): string => {
  const raw = firstRouteParam(from)
  if (!raw || !isTabFromParam(raw)) return pathname
  const qs = new URLSearchParams({ from: raw }).toString()
  return pathname.includes('?') ? `${pathname}&${qs}` : `${pathname}?${qs}`
}

/** 경로에 단일 쿼리 파라미터 추가 (? 또는 &) */
export const appendQueryParam = (pathname: string, key: string, value: string | number): string => {
  const sep = pathname.includes('?') ? '&' : '?'
  return `${pathname}${sep}${encodeURIComponent(key)}=${encodeURIComponent(String(value))}`
}

/**
 * 행사 하위 화면 push 경로의 prefix.
 * - `tabFrom === 'today'` 면 today 탭의 mirrored route(`/(app)/today/events/...`) 사용
 *   → iOS 스와이프-뒤로가기가 today 스택 안에서 자연 pop 되어 TodaySchedule 로 복귀
 * - 그 외(events / noti / myinfo / 미지정)는 events 탭 정식 경로 사용
 */
export const eventStackBasePath = (tabFrom?: string | string[]): string =>
  firstRouteParam(tabFrom) === 'today' ? '/(app)/today/events' : '/(app)/events'

/**
 * Tabs 구조에서 다른 탭에서만 푸시된 경우 `router.back()`이 실패함 → 폴백으로 `navigate`.
 */
export const goBackOrNavigate = (fallbackHref: string): void => {
  if (router.canGoBack()) {
    router.back()
    return
  }
  router.navigate(toHref(fallbackHref))
}

/**
 * `router.push` 진입 후 폴백 복귀 경로 (?from 또는 기본 행사 목록).
 * - 검증된 `from`: 해당 탭
 * - 미지정/알수없음: 행사 탭 목록
 */
export const tabOriginBackFallbackHref = (from?: string | string[]): string => {
  const raw = firstRouteParam(from)
  if (raw && isTabFromParam(raw)) {
    return TAB_FALLBACK_HREF[raw]
  }
  return '/(app)/events'
}

/**
 * 행사 상세 `/(app)/events/[id]` (루트) 헤더용.
 * `?from=today|noti|myinfo` 로 들어온 경우 **항상** 해당 탭으로 `navigate`한다.
 * `goBackOrNavigate`의 `router.back()`은 전역 히스토리상 ‘이전 화면’(예: 알림)으로 가버릴 수 있어,
 * Today에서 열었는데 뒤로가기 시 알림 탭으로 가는 현상을 막는다.
 */
export const goBackOrTabOrigin = (from?: string | string[]): void => {
  const raw = firstRouteParam(from)
  if (raw === 'today' || raw === 'noti' || raw === 'myinfo') {
    router.navigate(toHref(TAB_FALLBACK_HREF[raw]))
    return
  }
  goBackOrNavigate(tabOriginBackFallbackHref(from))
}
