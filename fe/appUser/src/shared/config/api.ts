import { type ApiVersion,createApiConfig } from '@repo/api'

import { ENV } from './env'

export type { ApiConfig, ApiVersion, ClientType } from '@repo/api'
export { API_RESPONSE_CODES, AUTH_ERROR_CODES, BIZ_ERROR_CODES, getApiConfig, getApiErrorMessage, parseApiError } from '@repo/api'

const apiConfig = createApiConfig({ clientType: ENV.APP_PLATFORM, version: 'v1' })

export const API_CONFIG = apiConfig.config

/**
 * Gateway URL 생성 — v1 기본값, 두 번째 인자로 버전 직접 지정
 * @example buildApiUrl('/login') // => '/app/v1/login'
 * @example buildApiUrl('/member/getList', 'v2') // => '/app/v2/member/getList'
 */
export const buildApiUrl = (endpoint: string, version?: ApiVersion): string =>
  apiConfig.buildUrl(endpoint, version ? { version } : undefined)
