import { SSE_THIN_EVENT } from './sseThinCatalog'

/**
 * @see `server-docs/docs-spec/plans/done/sse-thin-event-redesign.md` §5.1, §5.3 (정본)
 * @see `server-docs/docs-api/system/notification/notificationSseController.html`
 */
export const FORCE_LOGOUT_THIN_TYPE = SSE_THIN_EVENT.FORCE_LOGOUT

export type SseClientTypeHint = 'web' | 'app'

export type SseForceLogoutThinData = {
  type: typeof FORCE_LOGOUT_THIN_TYPE
  clientNo?: number | null
  clientType?: SseClientTypeHint | null
  /** 서버가 내려주는 강제 로그아웃 사유 코드 (예: 'WEB_SINGLE_SESSION') — 동작 분기용 */
  reason?: string | null
  /** 서버가 내려주는 사용자 노출 한글 안내문구 (RevocationReason.getMessage()) — alert 직접 사용 */
  message?: string | null
}

export type ForceLogoutContext = {
  appPlatform: 'web' | 'app'
  currentClientNo: number | null
}

const innerRecordFromLine = (raw: string): Record<string, unknown> | null => {
  if (!String(raw)) return null
  let o: unknown
  try {
    o = JSON.parse(raw) as unknown
  } catch {
    return null
  }
  if (o == null || typeof o !== 'object' || Array.isArray(o)) return null
  const rec = o as Record<string, unknown>
  if (
    'data' in rec &&
    rec.data != null &&
    typeof rec.data === 'object' &&
    !Array.isArray(rec.data)
  ) {
    return rec.data as Record<string, unknown>
  }
  return rec
}

const readClientNo = (v: unknown): number | null | undefined => {
  if (v === null) return null
  if (v === undefined) return undefined
  if (typeof v === 'number' && !Number.isNaN(v)) return v
  if (typeof v === 'string' && v.length > 0) {
    const n = Number(v)
    return Number.isNaN(n) ? undefined : n
  }
  return undefined
}

/**
 * @param eventName `ev.event` — thin `data.type` 누락 시에만 `event` 이름으로 보강
 */
export const parseSseForceLogoutThinData = (
  raw: string | null | undefined,
  eventName: string
): SseForceLogoutThinData | null => {
  if (eventName !== FORCE_LOGOUT_THIN_TYPE) return null
  const inner = innerRecordFromLine(raw == null ? '' : String(raw))
  if (inner == null) return null

  const t = inner.type
  if (t != null && t !== FORCE_LOGOUT_THIN_TYPE) {
    return null
  }

  let outClientNo: number | null | undefined
  if ('clientNo' in inner) {
    const c = readClientNo(inner.clientNo)
    if (c === undefined) return null
    outClientNo = c
  }

  let outClientType: SseClientTypeHint | null | undefined
  if ('clientType' in inner) {
    const ctv = inner.clientType
    if (ctv === null) {
      outClientType = null
    } else if (ctv === 'web' || ctv === 'app') {
      outClientType = ctv
    } else {
      return null
    }
  }

  let outReason: string | null | undefined
  if ('reason' in inner) {
    const r = inner.reason
    if (r === null) {
      outReason = null
    } else if (typeof r === 'string') {
      outReason = r
    } else {
      return null
    }
  }

  const out: SseForceLogoutThinData = { type: FORCE_LOGOUT_THIN_TYPE }
  if (outClientNo !== undefined) {
    out.clientNo = outClientNo
  }
  if (outClientType !== undefined) {
    out.clientType = outClientType
  }
  if (outReason !== undefined) {
    out.reason = outReason
  }

  if ('message' in inner) {
    const m = inner.message
    if (m === null) {
      out.message = null
    } else if (typeof m === 'string') {
      out.message = m
    }
    // 비문자열이면 무시 (forward-compat — 파싱 실패로 이벤트 자체를 버리지 않음)
  }

  return out
}

/**
 * @see `sse-thin-event-redesign.md` §5.3
 */
export const isForceLogoutForThisClient = (
  data: SseForceLogoutThinData,
  ctx: ForceLogoutContext
): boolean => {
  const ct = data.clientType
  if (ct === 'app' && ctx.appPlatform === 'web') return false
  if (ct === 'web' && ctx.appPlatform === 'app') return false

  const hintNo = data.clientNo
  if (hintNo != null && ctx.currentClientNo != null && hintNo !== ctx.currentClientNo) {
    return false
  }
  return true
}
