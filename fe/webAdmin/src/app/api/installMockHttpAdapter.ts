import { API_RESPONSE_CODES } from '@repo/api'
import type { AxiosResponse, InternalAxiosRequestConfig } from 'axios'

import { getHttpClient } from '../../../../packages/api/src/http/client'

import { isMockAuthEnabled } from '@/shared/lib/auth/mockAuth'
import { resolveMockHttpData } from '@/shared/mock/resolveMockHttpData'

let _installed = false

const buildJsonResponse = <T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200
): AxiosResponse<T> => ({
  data,
  status,
  statusText: 'OK',
  headers: {},
  config,
})

const buildServerOk = (config: InternalAxiosRequestConfig, payload: unknown): AxiosResponse => {
  if (config.responseType === 'blob') {
    const blob = new Blob(['mock'], {
      type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    })
    return buildJsonResponse(config, blob)
  }

  return buildJsonResponse(config, {
    code: API_RESPONSE_CODES.SUCCESS,
    message: 'OK',
    data: payload ?? null,
    success: true,
  })
}

/**
 * VITE_MOCK_AUTH=true 일 때 @repo/api axios 클라이언트에 mock adapter 부착.
 * 모든 POST(/web|/sys) 요청을 로컬 mock 데이터로 응답 — @repo/api 모듈 수정 없음.
 */
export const installMockHttpAdapterIfEnabled = (): void => {
  if (!isMockAuthEnabled() || _installed) return
  _installed = true

  const client = getHttpClient()

  client.interceptors.request.use((config) => {
    if (!isMockAuthEnabled()) return config

    config.adapter = async (cfg) => {
      const payload = resolveMockHttpData(cfg.url ?? '', cfg.data)
      return buildServerOk(cfg, payload)
    }

    return config
  })
}
