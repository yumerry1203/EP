import axios, { AxiosError, type AxiosInstance, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios'

import { API_RESPONSE_CODES, AUTH_ERROR_CODES, BIZ_ERROR_CODES } from '../constants'
import { getApiConfig } from '../setup'
import type { ApiError, ServerResponse } from '../types/api'
import { isMatchedPath } from './path-matcher'
import { handleTokenRefresh, resetRefreshState } from './refresh'

type RequestConfigWithEpoch = InternalAxiosRequestConfig & {
  _authEpochAtSend?: number
}

const mergeAbortSignals = (a: AbortSignal, b: AbortSignal): AbortSignal => {
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.any === 'function') {
    return AbortSignal.any([a, b])
  }
  const merged = new AbortController()
  const onAbort = (): void => {
    merged.abort()
    // 한쪽이 abort 되면 양쪽 리스너 모두 제거 — abort 안 된 반대 신호에 잔존 리스너 방지
    a.removeEventListener('abort', onAbort)
    b.removeEventListener('abort', onAbort)
  }
  if (a.aborted || b.aborted) {
    onAbort()
    return merged.signal
  }
  a.addEventListener('abort', onAbort)
  b.addEventListener('abort', onAbort)
  return merged.signal
}

let _client: AxiosInstance | null = null

export const getHttpClient = (): AxiosInstance => {
  if (!_client) _client = createAxiosClient()
  return _client
}

/** 테스트용 / setupApi 재호출 시 리셋 */
export const resetHttpClient = (): void => {
  _client = null
  resetRefreshState()
}

const createAxiosClient = (): AxiosInstance => {
  const cfg = getApiConfig()

  const client = axios.create({
    baseURL: cfg.baseURL,
    timeout: 30000,
    headers: { 'Content-Type': 'application/json' },
  })

  // 요청 인터셉터: 토큰 주입 + 세션 AbortSignal / epoch 스냅샷
  client.interceptors.request.use(
    async (config: InternalAxiosRequestConfig) => {
      const token = await cfg.getAccessToken()
      if (token && config.headers) {
        config.headers.Authorization = `Bearer ${token}`
      }
      // 타임존 헤더 주입 (appUser — 해외 사용자 로컬 시간대)
      const tz = cfg.getClientTimezone?.()
      if (tz && config.headers) {
        config.headers['X-Client-Timezone'] = tz
      }
      const requestUrl = config.url ?? ''
      const isSessionEntryPath = isMatchedPath(requestUrl, cfg.noGlobalRequestAbortPaths)
      // POST /login 등: authEpoch 스냅샷이 있으면 탭/로그아웃으로 epoch만 바뀌어도 성공 응답이 SESSION_SUPERSEDED로 폐기됨 → 미부착
      if (cfg.getAuthEpoch && !isSessionEntryPath) {
        ;(config as RequestConfigWithEpoch)._authEpochAtSend = cfg.getAuthEpoch()
      }
      // 다 탭: storage → clearAuth → abort() 시 POST /login 이 끊기면 네트워크 200 + ERR_CANCELED 불일치
      const logoutSig = !isSessionEntryPath ? cfg.getRequestAbortSignal?.() : undefined
      if (logoutSig) {
        if (config.signal) {
          config.signal = mergeAbortSignals(config.signal as AbortSignal, logoutSig)
        } else {
          config.signal = logoutSig
        }
      }
      return config
    },
    (error: unknown) => Promise.reject(error)
  )

  // 응답 인터셉터
  client.interceptors.response.use(
    (response: AxiosResponse<ServerResponse>) => {
      const conf = response.config as RequestConfigWithEpoch
      if (
        cfg.getAuthEpoch &&
        conf._authEpochAtSend !== undefined &&
        conf._authEpochAtSend !== cfg.getAuthEpoch()
      ) {
        return Promise.reject({
          code: 'SESSION_SUPERSEDED',
          message: '세션이 변경되어 응답을 반영하지 않습니다.',
        } as ApiError)
      }

      const serverResponse = response.data as ServerResponse

      // 비즈 에러(서버가 code 를 내려준 경우)의 문구는 서버 담당 — FE 폴백 없음(2026-06-13).
      // 서버 message 가 비면 '' 로 두고, 소비처가 `if(message)` 로 빈 표시를 가드한다.
      // (네트워크·404/5xx 등 서버가 줄 수 없는 케이스의 문구만 아래 error 핸들러에서 FE 가 채움)
      if (serverResponse.success === false) {
        return Promise.reject({
          code: serverResponse.code,
          message: serverResponse.message || '',
          status: response.status,
        } as ApiError)
      }

      if (
        serverResponse.code !== undefined &&
        serverResponse.code !== API_RESPONSE_CODES.SUCCESS
      ) {
        return Promise.reject({
          code: serverResponse.code,
          message: serverResponse.message || '',
          status: response.status,
        } as ApiError)
      }

      return response
    },
    async (error: AxiosError) => {
      if (error.code === 'ERR_CANCELED') {
        return Promise.reject({
          code: 'REQUEST_ABORTED',
          message: '요청이 취소되었습니다.',
        } as ApiError)
      }

      const originalRequest = error.config as InternalAxiosRequestConfig & { _retry?: boolean }

      if (!error.response) {
        return Promise.reject({
          code: 'NETWORK_ERROR',
          message: '네트워크 오류가 발생했습니다. 인터넷 연결을 확인해주세요.',
        } as ApiError)
      }

      const serverResponse = error.response.data as ServerResponse

      if (!serverResponse?.code) {
        return Promise.reject({
          code: error.response.status,
          message: error.message || '서버 오류가 발생했습니다.',
          status: error.response.status,
        } as ApiError)
      }

      const apiError: ApiError = {
        code: serverResponse.code,
        message: serverResponse.message || '',
        status: error.response.status,
      }

      // 403 Forbidden
      if (error.response.status === 403) {
        cfg.onForbidden?.()
        return Promise.reject(apiError)
      }

      /**
       * 레이트리밋: HTTP 429 또는 비즈 코드 13005.
       * 게이트웨이가 동일 응답에 HTTP 401을 줄 수 있어, 아래 `isUnauthorized`보다 먼저 배제하지 않으면
       * refresh → 실패 → clearTokens/onAuthError 로 다탭 로그아웃으로 이어질 수 있음.
       */
      const codeRaw = serverResponse.code as number | string
      const codeNum = typeof codeRaw === 'number' ? codeRaw : Number(codeRaw)
      const isRateLimited =
        error.response.status === 429 ||
        codeRaw === '13005' ||
        (Number.isFinite(codeNum) && codeNum === BIZ_ERROR_CODES.TOO_MANY_REQUESTS)

      if (isRateLimited) {
        return Promise.reject(apiError)
      }

      const isJwtError =
        typeof serverResponse.code === 'number' &&
        serverResponse.code >= AUTH_ERROR_CODES.JWT_ERROR.MIN &&
        serverResponse.code <= AUTH_ERROR_CODES.JWT_ERROR.MAX
      const isUnauthorized =
        serverResponse.code === AUTH_ERROR_CODES.UNAUTHORIZED ||
        error.response.status === 401

      if (!isJwtError && !isUnauthorized) {
        return Promise.reject(apiError)
      }

      const requestUrl = originalRequest?.url ?? ''

      // 공개 API: 리프레시 없이 에러만 반환
      const publicPaths = cfg.publicPaths ?? []
      if (isMatchedPath(requestUrl, publicPaths)) {
        return Promise.reject(apiError)
      }

      // skipPaths: 리다이렉트·리프레시 없이 에러만 반환
      const skipPaths = cfg.skipPaths ?? []
      if (isMatchedPath(requestUrl, skipPaths)) {
        return Promise.reject(apiError)
      }

      if (!originalRequest._retry) {
        return handleTokenRefresh(originalRequest, apiError, (config) => client(config))
      }

      await cfg.clearTokens()
      await cfg.onAuthError(apiError)
      return Promise.reject(apiError)
    }
  )

  return client
}
