import { apiPostSys } from '../http/api-client'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** POST /sys/v1/log/insertPageView 요청 바디 */
export interface InsertPageViewRequest {
  /** 페이지 URL — 필수, max 500 */
  pageUrl: string
  /** 페이지 타이틀 — max 200 */
  pageTitle?: string
  /** 직전 페이지 URL — max 500 */
  referrer?: string
  /** 클라이언트 세션 ID — max 100 */
  sessionId?: string
  /** 디바이스 유형 — max 20 ('desktop' | 'tablet' | 'mobile') */
  deviceType?: string
  /** 브라우저 — max 50 ('Chrome' | 'Edge' | ...) */
  browserType?: string
  /** 화면 해상도 — max 20 ('1920x1080') */
  screenResolution?: string
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST /sys/v1/log/insertPageView — 페이지뷰 로그 적재
 *
 * - 인증: optional. `X-Client-No` / `X-User-No` 는 Gateway가 JWT에서 자동 주입 (비로그인 시 null)
 * - `X-Forwarded-For` / `User-Agent` 는 Gateway/브라우저 자동 주입 — FE는 헤더 안 보냄
 * - 응답 body 무의미 — `Promise<void>` 반환
 */
export const insertPageView = (request: InsertPageViewRequest): Promise<void> =>
  apiPostSys('/log/insertPageView', request)
