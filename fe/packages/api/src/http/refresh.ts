import axios, { isAxiosError, type InternalAxiosRequestConfig } from 'axios'

import { API_RESPONSE_CODES } from '../constants'
import { buildApiUrl } from '../config'
import { getApiConfig } from '../setup'
import type { ApiError, ServerResponse } from '../types/api'

let isRefreshing = false
let failedQueue: Array<{ resolve: (token: string) => void; reject: (err: ApiError) => void }> = []

class RefreshTokenMissingError extends Error {
  constructor() {
    super('refreshToken 없음')
    this.name = 'RefreshTokenMissingError'
  }
}

class SessionSupersededDuringRefreshError extends Error {
  constructor() {
    super('세션 교체로 refresh 반영 생략')
    this.name = 'SessionSupersededDuringRefreshError'
  }
}

export const resetRefreshState = (): void => {
  isRefreshing = false
  failedQueue = []
}

const processQueue = (error: ApiError | null, token: string | null = null): void => {
  failedQueue.forEach((item) => {
    if (error) item.reject(error)
    else item.resolve(token!)
  })
  failedQueue = []
}

export const handleTokenRefresh = async (
  originalRequest: InternalAxiosRequestConfig & { _retry?: boolean },
  apiError: ApiError,
  retryRequest: (config: InternalAxiosRequestConfig) => Promise<unknown>
): Promise<unknown> => {
  // 1) 무한 루프 방지: 이미 재시도한 요청이면 refresh 시도 안 함
  if (originalRequest._retry) {
    return Promise.reject(apiError)
  }

  if (isRefreshing) {
    return new Promise<string>((resolve, reject) => {
      failedQueue.push({ resolve, reject })
    })
      .then((token) => {
        originalRequest.headers = originalRequest.headers ?? {}
        originalRequest.headers.Authorization = `Bearer ${token}`
        return retryRequest(originalRequest)
      })
      .catch((err) => Promise.reject(err))
  }

  originalRequest._retry = true
  isRefreshing = true

  const cfg = getApiConfig()
  const runWrapped = cfg.wrapTokenRefreshExecution ?? ((fn: () => Promise<string>) => fn())
  /** refresh 진입 직전 세대 — 다탭·재로그인으로 AuthInit·setAuth가 epoch 를 올리면 catch 에서 onAuthError 생략 */
  const sessionEpochBeforeRefresh = cfg.getAuthEpoch?.()
  /** POST /session/refresh 요청 body 에 실었던 RT — 실패 직전 다른 탭이 새 RT 를 썼으면 clearTokens/전역 로그아웃 생략 */
  let lastRefreshTokenUsed: string | null = null

  try {
    const newAccessToken = await runWrapped(async () => {
      const epochAtStart = cfg.getAuthEpoch?.()
      const refreshToken = await cfg.getRefreshToken()
      if (typeof refreshToken === 'string' && refreshToken.length > 0) {
        lastRefreshTokenUsed = refreshToken
      }

      if (!refreshToken) {
        throw new RefreshTokenMissingError()
      }

      const refreshUrl = `${cfg.baseURL}${buildApiUrl('/session/refresh', {
        clientType: cfg.clientType,
        version: cfg.version,
      })}`

      const postOpts: {
        headers: { 'Content-Type': string }
        signal?: AbortSignal
        timeout?: number
      } = {
        headers: { 'Content-Type': 'application/json' },
        // refresh 가 응답 없이 멈추면 failedQueue 의 모든 대기 요청이 무한 대기한다(에러도 미표시).
        // 클라이언트 기본 타임아웃(30s)과 동일하게 부여해 멈춘 refresh 가 reject → 큐 drain 되게 한다.
        timeout: 30_000,
      }
      const sig = cfg.getRequestAbortSignal?.()
      if (sig) postOpts.signal = sig

      const response = await axios.post<
        ServerResponse<{
          type: 'LOGIN_COMPLETE'
          accessToken: string
          refreshToken: string
          expiresInSeconds: number
          issuedAt: string
        }>
      >(refreshUrl, { refreshToken }, postOpts)

      const envelope = response.data
      if (
        envelope.success === false ||
        (typeof envelope.code === 'number' && envelope.code !== API_RESPONSE_CODES.SUCCESS)
      ) {
        const refreshEnvError: ApiError = {
          code: envelope.code,
          message: envelope.message || '세션 갱신에 실패했습니다.',
          status: response.status,
        }
        throw refreshEnvError
      }

      const refreshedAccessToken = response.data.data?.accessToken
      const newRefreshToken = response.data.data?.refreshToken

      if (!refreshedAccessToken || !newRefreshToken) {
        const incomplete: ApiError = {
          code: 'REFRESH_RESPONSE_INCOMPLETE',
          message: 'refresh 응답에 accessToken/refreshToken 없음',
          status: response.status,
        }
        throw incomplete
      }

      if (epochAtStart !== undefined && cfg.getAuthEpoch?.() !== epochAtStart) {
        throw new SessionSupersededDuringRefreshError()
      }

      await cfg.setTokens(refreshedAccessToken, newRefreshToken)
      return refreshedAccessToken
    })

    isRefreshing = false
    processQueue(null, newAccessToken)

    originalRequest.headers = originalRequest.headers ?? {}
    originalRequest.headers.Authorization = `Bearer ${newAccessToken}`
    return retryRequest(originalRequest)
  } catch (err) {
    isRefreshing = false

    if (err instanceof SessionSupersededDuringRefreshError) {
      const superseded: ApiError = {
        code: 'SESSION_SUPERSEDED',
        message: '세션이 변경되어 토큰 갱신을 반영하지 않습니다.',
      }
      processQueue(superseded, null)
      return Promise.reject(superseded)
    }

    if (isAxiosError(err) && err.code === 'ERR_CANCELED') {
      const aborted: ApiError = {
        code: 'REQUEST_ABORTED',
        message: '요청이 취소되었습니다.',
      }
      processQueue(aborted, null)
      return Promise.reject(aborted)
    }

    if (cfg.getAuthEpoch && sessionEpochBeforeRefresh !== undefined && cfg.getAuthEpoch() !== sessionEpochBeforeRefresh) {
      const superseded: ApiError = {
        code: 'SESSION_SUPERSEDED',
        message: '세션이 변경되어 토큰 갱신 실패를 반영하지 않습니다.',
      }
      processQueue(superseded, null)
      return Promise.reject(superseded)
    }

    if (lastRefreshTokenUsed && cfg.peekRefreshTokenForSupersedeCheck) {
      // 다른 탭이 이미 새 RT를 수립했으면 이 실패는 무시 (SESSION_SUPERSEDED).
      // 동기 peek만 사용 — 에러 경로에서 getRefreshToken() 재Await 시 reject/throw가 상위 catch를 깨뜨리는 것을 방지.
      let currentRt: string | null = null
      try {
        currentRt = cfg.peekRefreshTokenForSupersedeCheck()
      } catch {
        currentRt = null
      }
      if (currentRt != null && currentRt.length > 0 && currentRt !== lastRefreshTokenUsed) {
        const superseded: ApiError = {
          code: 'SESSION_SUPERSEDED',
          message: '세션이 갱신되어 이전 토큰 갱신을 취소합니다.',
        }
        processQueue(superseded, null)
        return Promise.reject(superseded)
      }
    }

    const clearCtx = lastRefreshTokenUsed ? { lastRefreshTokenUsed } : undefined

    if (err instanceof RefreshTokenMissingError) {
      processQueue(apiError, null)
      await cfg.clearTokens(clearCtx)
      await cfg.onAuthError(apiError)
      return Promise.reject(apiError)
    }

    const errorToReject: ApiError =
      err != null && typeof (err as ApiError).code !== 'undefined'
        ? (err as ApiError)
        : apiError
    processQueue(errorToReject, null)
    await cfg.clearTokens(clearCtx)
    await cfg.onAuthError(errorToReject)
    return Promise.reject(errorToReject)
  }
}
