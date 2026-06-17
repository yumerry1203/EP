import { insertPageView } from '@repo/api/sys-log'

import {
  detectBrowserType,
  detectDeviceType,
  detectScreenResolution,
} from '@/shared/lib/pageViewDevice'
import { getPageViewSessionId } from '@/shared/lib/pageViewSession'

import { router } from '../router/router'

/**
 * 페이지뷰 추적 부수효과 — 모듈 import 시 1회 등록.
 *
 * - `router.subscribe('onResolved')`로 라우트 해석 완료 시점마다 호출
 * - **pathname만** 비교하여 동일 시 skip (search/hash 변경은 무시 — 정책 결정)
 * - StrictMode 이중 등록 방지: 모듈 스코프 `_installed` 플래그
 * - 비로그인 페이지에서도 동작 (`log/insertPageView` 가 publicPaths 등록됨)
 * - 실패는 silent (DEV 콘솔 warn 만)
 *
 * `app/providers/index.tsx` 에서 부수효과 import 1회로 활성화된다.
 */

let _installed = false
let _lastPathname: string | null = null

const PAGE_URL_MAX = 500
const PAGE_TITLE_MAX = 200
const REFERRER_MAX = 500

const sendPageView = (pathname: string, previousPathname: string | null): void => {
  // 최초 진입은 document.referrer (외부 유입, 직접 접속 시 빈 문자열), 이후는 직전 webAdmin pathname
  const referrer = previousPathname ?? document.referrer

  void insertPageView({
    pageUrl: pathname.slice(0, PAGE_URL_MAX),
    pageTitle: document.title.slice(0, PAGE_TITLE_MAX),
    referrer: referrer.slice(0, REFERRER_MAX),
    sessionId: getPageViewSessionId(),
    deviceType: detectDeviceType(),
    browserType: detectBrowserType(),
    screenResolution: detectScreenResolution(),
  }).catch((err) => {
    if (import.meta.env.DEV) {
      console.warn('[PageViewTracker] insertPageView failed', err)
    }
  })
}

const setupPageViewTracker = (): void => {
  if (_installed) return
  _installed = true

  router.subscribe('onResolved', ({ toLocation }) => {
    const pathname = toLocation.pathname
    if (_lastPathname === pathname) return

    const previousPathname = _lastPathname
    _lastPathname = pathname
    sendPageView(pathname, previousPathname)
  })
}

setupPageViewTracker()
