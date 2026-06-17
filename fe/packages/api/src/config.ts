/**
 * 클라이언트 타입
 * - 'app': 모바일 앱
 * - 'web': 웹 애플리케이션
 */
export type ClientType = 'app' | 'web'

/**
 * API 버전
 */
export type ApiVersion = 'v1' | 'v2'

/**
 * API 설정 인터페이스
 */
export interface ApiConfig {
  clientType: ClientType
  version: ApiVersion
}

/**
 * Gateway 패턴 URL 생성 — 앱 플랫폼 라우팅 (web / app)
 *
 * 대부분의 비즈니스 API에 사용. 첫 세그먼트는 setupApi()에서 설정한 clientType.
 *
 * @example
 * buildApiUrl('/login', { clientType: 'web', version: 'v1' }) // => '/web/v1/login'
 */
export const buildApiUrl = (endpoint: string, config: ApiConfig): string => {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  return `/${config.clientType}/${config.version}${normalizedEndpoint}`
}

/**
 * System Gateway 패턴 URL 생성 — 시스템 공통 라우팅 (sys)
 *
 * 앱 플랫폼(web/app)에 종속되지 않는 시스템 공용 API에 사용.
 * - 공통코드 (commonCode)
 * - 실시간 SSE 연결 (`POST /sys/v1/sse/connect`) — webAdmin은 `apiPost*` 불가, `buildSysApiUrl('/sse/connect')` + `@microsoft/fetch-event-source` 등
 * (알림 **목록** 조회 `GET/POST …/notifications/getNotificationList` 는 biz 경로 `apiPost` 사용)
 *
 * @example
 * buildSysApiUrl('/commonCode/getCommonCodeGroupedList', 'v1') // => '/sys/v1/commonCode/...'
 * buildSysApiUrl('/sse/connect', 'v1') // => '/sys/v1/sse/connect'
 */
export const buildSysApiUrl = (endpoint: string, version: ApiVersion): string => {
  const normalizedEndpoint = endpoint.startsWith('/') ? endpoint : `/${endpoint}`
  return `/sys/${version}${normalizedEndpoint}`
}

/**
 * API 설정 팩토리 함수
 * 프로젝트별로 clientType을 고정하고 buildApiUrl을 간편하게 사용
 *
 * @param defaultConfig 기본 API 설정
 * @returns buildApiUrl 래퍼 함수
 *
 * @example
 * // webAdmin에서
 * const { buildUrl } = createApiConfig({ clientType: 'web', version: 'v1' })
 * buildUrl('/login') // => '/web/v1/login'
 *
 * // appUser에서
 * const { buildUrl } = createApiConfig({ clientType: 'app', version: 'v1' })
 * buildUrl('/login') // => '/app/v1/login'
 */
export const createApiConfig = (defaultConfig: ApiConfig) => {
  return {
    config: defaultConfig,
    buildUrl: (endpoint: string, overrideConfig?: Partial<ApiConfig>) => {
      return buildApiUrl(endpoint, { ...defaultConfig, ...overrideConfig })
    },
  }
}
