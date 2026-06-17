/**
 * API 설정 - webAdmin (웹 관리자)
 *
 * - `buildApiUrl`: biz Gateway (`/web/v1/...`) — createApiConfig 기반
 * - `buildSysApiUrl` · `getApiConfig`: `@repo/api`와 동일 (시스템 경로 `/sys/v1/...`, baseURL 등)
 *   소비자 앱에서는 URL/설정 조립은 이 파일만 경유 (webAdmin-reviewer §3)
 */
import { createApiConfig } from '@repo/api'

/**
 * webAdmin용 API 설정
 * clientType: 'web', version: 'v1'
 */
const apiConfig = createApiConfig({
  clientType: 'web',
  version: 'v1',
})

/**
 * API 설정 상수 (호환성 유지)
 */
export const API_CONFIG = apiConfig.config

/**
 * Gateway 패턴 URL 생성
 * 
 * @param endpoint API 엔드포인트 (예: '/login', '/session/getUserContext')
 * @returns Gateway URL (예: '/web/v1/login')
 * 
 * @example
 * buildApiUrl('/login') // => '/web/v1/login'
 * buildApiUrl('/session/getUserContext') // => '/web/v1/session/getUserContext'
 * buildApiUrl('/signup/insertClient') // => '/web/v1/signup/insertClient'
 */
export const buildApiUrl = apiConfig.buildUrl

/** 시스템 Gateway (`/sys/{version}/...`) — SSE·commonCode 등. `setupApi`의 version 사용. */
export { buildSysApiUrl, getApiConfig } from '@repo/api'
