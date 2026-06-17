/**
 * 페이지뷰 추적용 sessionId — localStorage 영구 저장.
 *
 * - 최초 1회 생성 후 모든 탭·세션·재방문에서 동일 ID 재사용
 * - localStorage 차단 환경(Safari Private 등)은 in-memory fallback (탭 단위)
 */

const STORAGE_KEY = 'webadmin-page-view-session-id'

let _memorySessionId: string | null = null

const generateId = (): string => {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID()
  }
  return `${Date.now()}-${Math.random().toString(36).slice(2)}`
}

export const getPageViewSessionId = (): string => {
  try {
    const cached = localStorage.getItem(STORAGE_KEY)
    if (cached) return cached
    const id = generateId()
    localStorage.setItem(STORAGE_KEY, id)
    return id
  } catch {
    // localStorage 차단 환경 — 탭 단위 in-memory fallback
    if (_memorySessionId) return _memorySessionId
    _memorySessionId = `mem-${generateId()}`
    return _memorySessionId
  }
}
