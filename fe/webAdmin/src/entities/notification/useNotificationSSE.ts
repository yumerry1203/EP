import { fetchEventSource } from '@microsoft/fetch-event-source'
import { refresh } from '@repo/common-code'
import { useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'

import { buildSysApiUrl, getApiConfig } from '@/shared/config/api'
import { mergeWithLogoutAbort } from '@/shared/lib/auth/requestScope'
import { getAccessToken } from '@/shared/lib/auth/storage'

import {
  type ForceLogoutContext,
  isForceLogoutForThisClient,
  parseSseForceLogoutThinData,
  type SseForceLogoutThinData,
} from './sseForceLogout'
import { SSE_THIN_EVENT } from './sseThinCatalog'
import { NOTIFICATION_LIST_QUERY_KEY } from './useNotificationListFetch'

/**
 * Thin SSE(B): connect 본문 없음 — `{}` 만 전송 (Content-Type 유지).
 * @see `server-docs/docs-spec/plans/done/sse-thin-event-redesign.md` §3.1
 */
const SSE_CONNECT_BODY_JSON = JSON.stringify({})

/**
 * code-mapping 쿼리 키. SSE `CODE_MAPPING_CHANGED` 수신 시 invalidate 대상.
 * 향후 code-mapping entities 조회 훅 신설 시 그 파일로 이전하고 여기서 import하도록 교체한다.
 * (ARCHITECTURE.md 규칙 15 — queryKey는 entity 훅 파일에서 export)
 */
export const CODE_MAPPING_QUERY_KEY = ['code-mapping'] as const

/** §6.1 jitter 상한(ms) */
const THIN_CODE_JITTER_MAX_MS = 2000
/** §6.1 동일 계열 이벤트 디바운스(ms) */
const THIN_CODE_DEBOUNCE_MS = 5000

export interface UseNotificationSSEOptions {
  enabled: boolean
  /**
   * AT 변경 시 SSE 재연결 트리거 — F5 후 만료 AT로 실패한 연결이 refresh 이후 복구됨.
   * `enabled`가 false→true로 바뀔 때는 이미 재연결되므로 truthy→truthy 전환만 담당.
   */
  accessToken?: string | null
  getForceLogoutContext?: () => ForceLogoutContext
  onForceLogout?: (data: SseForceLogoutThinData) => void | Promise<void>
}

/**
 * POST /sys/v1/sse/connect — thin 이벤트 채널 (Gateway `sys`)
 *
 * - `@microsoft/fetch-event-source`: POST + Bearer, Last-Event-Id 재연결
 * - `clearAuth` 시 `mergeWithLogoutAbort`
 */
export const useNotificationSSE = ({
  enabled,
  accessToken,
  getForceLogoutContext,
  onForceLogout,
}: UseNotificationSSEOptions) => {
  const queryClient = useQueryClient()

  useEffect(() => {
    if (!enabled) return

    const ac = new AbortController()
    const signal = mergeWithLogoutAbort(ac.signal)

    let lastCommonCodeSignal = 0
    let lastCodeMappingSignal = 0
    let forceLogoutFired = false
    const jitterIds: number[] = []

    const scheduleJittered = (fn: () => void): void => {
      const jitter = Math.floor(Math.random() * THIN_CODE_JITTER_MAX_MS)
      jitterIds.push(window.setTimeout(() => void fn(), jitter))
    }

    const invalidateNotificationQueries = (): void => {
      void queryClient.invalidateQueries({ queryKey: NOTIFICATION_LIST_QUERY_KEY })
    }

    const cfg = getApiConfig()
    const path = buildSysApiUrl('/sse/connect', cfg.version)
    const url = `${cfg.baseURL.replace(/\/$/, '')}${path}`

    const run = async () => {
      try {
        await fetchEventSource(url, {
          signal,
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'text/event-stream',
          },
          body: SSE_CONNECT_BODY_JSON,
          openWhenHidden: true,
          fetch: (input, init) => {
            const token = getAccessToken()
            const nextHeaders = new Headers(init?.headers as HeadersInit)
            if (token) nextHeaders.set('Authorization', `Bearer ${token}`)
            return globalThis.fetch(input, { ...init, headers: nextHeaders })
          },
          async onopen(response) {
            if (response.status === 401 || response.status === 403) {
              throw new Error('SSE_AUTH')
            }
            const ct = response.headers.get('content-type')
            if (!ct?.startsWith('text/event-stream')) {
              throw new Error(`SSE_BAD_CONTENT:${ct ?? ''}`)
            }
          },
          onmessage(ev) {
            const eventType = ev.event || 'message'
            switch (eventType) {
              case SSE_THIN_EVENT.NOTIFICATION_ARRIVED:
              case SSE_THIN_EVENT.CLIENT_NOTIFICATION_ARRIVED:
              case SSE_THIN_EVENT.NOTIFICATION_READ:
                invalidateNotificationQueries()
                break
              case SSE_THIN_EVENT.COMMON_CODE_CHANGED: {
                const now = Date.now()
                if (now - lastCommonCodeSignal < THIN_CODE_DEBOUNCE_MS) break
                lastCommonCodeSignal = now
                scheduleJittered(() => void refresh())
                break
              }
              case SSE_THIN_EVENT.CODE_MAPPING_CHANGED: {
                const now = Date.now()
                if (now - lastCodeMappingSignal < THIN_CODE_DEBOUNCE_MS) break
                lastCodeMappingSignal = now
                scheduleJittered(() => {
                  void queryClient.invalidateQueries({ queryKey: CODE_MAPPING_QUERY_KEY })
                })
                break
              }
              case SSE_THIN_EVENT.SYSTEM_BROADCAST:
                // §5.1: 후속 `GET /system/broadcast/latest` — webAdmin 전용 모달 미연동 시 noop
                break
              case SSE_THIN_EVENT.FORCE_LOGOUT: {
                if (forceLogoutFired) break
                const parsed = parseSseForceLogoutThinData(ev.data, eventType)
                if (parsed == null) break
                const ctx: ForceLogoutContext = getForceLogoutContext?.() ?? {
                  appPlatform: 'web',
                  currentClientNo: null,
                }
                if (!isForceLogoutForThisClient(parsed, ctx)) break
                forceLogoutFired = true
                void onForceLogout?.(parsed)
                break
              }
              default:
                break
            }
          },
          onerror(err) {
            if (signal.aborted) throw err
            const msg = err instanceof Error ? err.message : String(err)
            if (msg === 'SSE_AUTH' || msg.startsWith('SSE_BAD_CONTENT')) {
              throw err
            }
            return 3000
          },
        })
      } catch {
        /* abort 또는 onerror throw 시 종료 */
      }
    }

    void run()

    return () => {
      ac.abort()
      jitterIds.forEach(clearTimeout)
    }
    // accessToken 의존: AT truthy→truthy 교체(만료 AT → refresh 완료 AT) 시 SSE 재연결.
    // enabled false→true 전환(null→non-null)은 이미 재연결을 트리거하므로 이 dep은
    // "연결된 상태에서 AT가 갱신된 경우"만 담당 — 의도된 동작.
  }, [enabled, accessToken, getForceLogoutContext, onForceLogout, queryClient])
}
