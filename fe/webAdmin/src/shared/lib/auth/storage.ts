import { abortAllPendingApiRequests } from './requestScope'
import { WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY } from './singleSessionGrace'

/**
 * `clearAuth`/`clearTokens` 중 Zustand persist 미들웨어의 `setItem`을 억제한다.
 *
 * **문제**: `clearAuth()` 가 `localStorage.removeItem('auth-storage')` 후
 * `set({isAuthenticated:false,...})`를 호출하면, persist 미들웨어가 동기적으로
 * `setItem('auth-storage', ...)`을 실행해 제거한 키를 즉시 재생성한다.
 * 이 재생성이 다른 탭의 storage 이벤트를 촉발해 연쇄 `clearAuth` → 무한 remove/set 사이클을 유발.
 *
 * **해결**: clear 작업 중에만 `setItem`을 no-op으로 만든다. clear 직후 다음 `setAuth`(로그인)까지
 * 새 persist 쓰기가 필요 없으므로 안전하다.
 */
let _persistWriteSuppressed = false

/** `fn` 실행 동안 Zustand persist의 `setItem(AUTH_STORAGE_KEY, ...)` 호출을 무시한다. */
export const withPersistWriteSuppressed = (fn: () => void): void => {
  _persistWriteSuppressed = true
  try {
    fn()
  } finally {
    _persistWriteSuppressed = false
  }
}

/**
 * 인증 저장 전략
 * - Access Token: `localStorage['auth-access-token']` + `_memoryAT` 캐시 (탭 간 공유). 새 탭이 유효 AT로 첫 API부터 호출 가능 → RT 회전·다탭 refresh 경쟁 완화.
 *   - XSS 시 스크립트가 AT 문자열 읽기 가능 — httpOnly 미사용 시 제품 타협. `skipLocalStorage`는 이 탭 메모리만 비울 때(예: AT storage 이벤트 제거).
 * - Refresh/상태: Zustand persist `auth-storage` → localStorage (`authPersistWebStorage`)
 * - 아이디 저장: 이메일만 localStorage (LoginForm · rememberMe)
 *
 * [설계 결정] Refresh Token을 httpOnly 쿠키 대신 Web Storage에 저장하는 이유 (webAdmin·`web` 기준):
 *   - 이 앱은 브라우저·`localStorage` 기반 (제품 범위는 `app/config/authProductScope.ts` — RN 앱은 **미**포함)
 *   - HTTPS 전송으로 네트워크 탈취 위협 완화
 */

let _memoryAT: string | null = null

export type SetAccessTokenOptions = {
  /** true: 메모리만 갱신 — 공용 `auth-access-token` 키는 건드리지 않을 때 */
  skipLocalStorage?: boolean
}

const AUTH_REMEMBER_KEY = 'auth-remember'
export const AUTH_TOKEN_KEY = 'auth-token' // 하위 호환용 clear만 사용
export const AUTH_STORAGE_KEY = 'auth-storage'
/** Access Token: localStorage 키 (탭 간 공유) */
export const AUTH_ACCESS_TOKEN_KEY = 'auth-access-token'
/** 아이디 기억하기: 이메일만 저장 (JWT 아님) */
export const AUTH_SAVED_EMAIL_KEY = 'auth-saved-email'
/** 회원가입 완료 세션 키 (로그인 성공 시 제거) */
export const SIGNUP_COMPLETED_KEY = 'signup-completed'
/**
 * 다른 탭에서 다른 계정으로 로그인해 공용 localStorage 는 상대 쪽 토큰인데, 이 탭은 이전 세션 → API·가드는 미인증으로.
 * (clearAuth로 localStorage 를 지우면 정상 탭 세션도 함께 깨짐)
 */
const AUTH_FOREIGN_KICK_KEY = 'webadmin-auth-foreign-kick'

export const isAuthForeignKickedInThisTab = (): boolean =>
  typeof window !== 'undefined' && sessionStorage.getItem(AUTH_FOREIGN_KICK_KEY) === '1'

/** 명시적 로그아웃·로그인 성공 직전에 호출 */
export const clearAuthForeignKick = (): void => {
  if (typeof window !== 'undefined') sessionStorage.removeItem(AUTH_FOREIGN_KICK_KEY)
}

/** 다른 탭의 계정이 공용 스토리지를 점유 — 이 탭만 로그인 화면으로: 플래그 + persist get/set 훅 */
export const markThisTabKickedByForeignLogin = (): void => {
  if (typeof window === 'undefined') return
  sessionStorage.setItem(AUTH_FOREIGN_KICK_KEY, '1')
}

/** foreign-kick 탭은 null. 그 외 localStorage 우선(다 탭·새 탭 즉시 사용) */
export const getAccessToken = (): string | null => {
  if (isAuthForeignKickedInThisTab()) return null
  if (typeof window !== 'undefined') {
    const fromDisk = localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)
    if (fromDisk != null && fromDisk.length > 0) {
      _memoryAT = fromDisk
      return fromDisk
    }
  }
  return _memoryAT
}

/** AT 기록. 기본은 localStorage 동기화; `skipLocalStorage` 시 이 탭 메모리만. */
export const setAccessToken = (token: string | null, options?: SetAccessTokenOptions): void => {
  _memoryAT = token ?? null
  if (options?.skipLocalStorage || typeof window === 'undefined') return
  if (token == null || token === '') {
    localStorage.removeItem(AUTH_ACCESS_TOKEN_KEY)
    return
  }
  localStorage.setItem(AUTH_ACCESS_TOKEN_KEY, token)
}

/**
 * Zustand auth persist — RT·user 등 탭 간 공유
 * - 쓰기: localStorage, `auth-storage`는 session 쪽 중복 제거(마이그레이션)
 * - 읽기: local 우선, 없으면 session(이전 rememberMe=false 세션)
 */
export const authPersistWebStorage: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> = {
  getItem: (name: string): string | null => {
    if (typeof window === 'undefined') return null
    if (name === AUTH_STORAGE_KEY) {
      if (isAuthForeignKickedInThisTab()) {
        return null
      }
      return localStorage.getItem(name) ?? sessionStorage.getItem(name)
    }
    return localStorage.getItem(name)
  },
  setItem: (name: string, value: string): void => {
    if (typeof window === 'undefined') return
    if (name === AUTH_STORAGE_KEY && _persistWriteSuppressed) return
    if (name === AUTH_STORAGE_KEY && isAuthForeignKickedInThisTab()) {
      return
    }
    localStorage.setItem(name, value)
    if (name === AUTH_STORAGE_KEY) sessionStorage.removeItem(name)
  },
  removeItem: (name: string): void => {
    if (typeof window === 'undefined') return
    if (name === AUTH_STORAGE_KEY && isAuthForeignKickedInThisTab()) {
      return
    }
    localStorage.removeItem(name)
    sessionStorage.removeItem(name)
  },
}

/** 라우터 가드 동기 판별 — persist JSON 원문 */
export const readAuthPersistSnapshotRaw = (): string | null => {
  if (typeof window === 'undefined') return null
  return authPersistWebStorage.getItem(AUTH_STORAGE_KEY)
}

/** Zustand partialize와 동일 필드 — `storage` 이벤트·파싱용 (entities에서 setState 시 타입 단언) */
export interface AuthPersistSyncedSlice {
  user: unknown
  refreshToken: string | null
  isAuthenticated: boolean
  currentClient: unknown
  rememberMe: boolean
  pendingReagreeTermsList: unknown
}

/** persist JSON 문자열 → partialize 슬라이스. 실패 시 null */
export const parseAuthPersistSliceFromRaw = (raw: string): AuthPersistSyncedSlice | null => {
  try {
    const parsed = JSON.parse(raw) as { state?: Record<string, unknown> }
    const s = parsed?.state
    if (!s) return null
    const rt = s.refreshToken
    return {
      user: s.user ?? null,
      refreshToken: typeof rt === 'string' && rt.length > 0 ? rt : null,
      isAuthenticated: s.isAuthenticated === true,
      currentClient: s.currentClient ?? null,
      rememberMe: typeof s.rememberMe === 'boolean' ? s.rememberMe : true,
      pendingReagreeTermsList: s.pendingReagreeTermsList ?? null,
    }
  } catch {
    return null
  }
}

/**
 * Foreign-kick 필터 없이 브라우저에 저장된 `auth-storage` 원문 (다른 계정 스냅샷이 디스크에 남았는지 판별)
 */
export const readAuthStoragePhysicalRaw = (): string | null => {
  if (typeof window === 'undefined') return null
  return localStorage.getItem(AUTH_STORAGE_KEY) ?? sessionStorage.getItem(AUTH_STORAGE_KEY)
}

/** `readAuthStoragePhysicalRaw`에 기록된 user.userNo — persist 미반영·권탈 직후 재로그인 시 디스크=옛 계정 판별용 */
export const getPhysicalDiskUserId = (): number | undefined => {
  const raw = readAuthStoragePhysicalRaw()
  if (!raw) return undefined
  const slice = parseAuthPersistSliceFromRaw(raw)
  const u = slice?.user as { userNo?: number } | null | undefined
  if (u != null && typeof u === 'object' && 'userNo' in u && u.userNo != null) {
    return u.userNo
  }
  return undefined
}

/**
 * API refresh용 RT 선택.
 * - 다탭 동일 계정: 디스크 우선(`diskRefreshToken` = `getRefreshTokenFromAuthPersist()`).
 * - 디스크 persist가 아직 옛 계정(owner04)인데 메모리는 새 로그인(owner03)인 경우: 디스크 RT 쓰면 refresh 실패·clearAuth 연쇄 → **메모리 RT** 사용.
 */
export const pickRefreshTokenForApi = (
  state: {
    isAuthenticated: boolean
    refreshToken: string | null
    user: { userNo?: number } | null
  },
  diskRefreshToken: string | null,
  diskUserId: number | undefined
): string | null => {
  const memRt = state.refreshToken
  const meId = state.user?.userNo

  if (
    state.isAuthenticated &&
    typeof memRt === 'string' &&
    memRt.length > 0 &&
    meId != null &&
    diskUserId != null &&
    diskUserId !== meId
  ) {
    return memRt
  }
  return diskRefreshToken ?? memRt ?? null
}

/**
 * 다 탭·hydration 직전 대비: 메모리보다 디스크 persist의 RT를 우선 (다른 탭 refresh 반영)
 */
export const getRefreshTokenFromAuthPersist = (): string | null => {
  const raw = readAuthPersistSnapshotRaw()
  if (!raw) return null
  return parseAuthPersistSliceFromRaw(raw)?.refreshToken ?? null
}

export const setAuthRemember = (remember: boolean): void => {
  if (remember) localStorage.setItem(AUTH_REMEMBER_KEY, '1')
  else localStorage.removeItem(AUTH_REMEMBER_KEY)
}

export const getSavedEmail = (): string => {
  if (typeof window === 'undefined') return ''
  return localStorage.getItem(AUTH_SAVED_EMAIL_KEY) ?? ''
}

export const setSavedEmail = (email: string): void => {
  if (email) localStorage.setItem(AUTH_SAVED_EMAIL_KEY, email)
  else localStorage.removeItem(AUTH_SAVED_EMAIL_KEY)
}

const LOCAL_KEYS = [
  AUTH_TOKEN_KEY,
  AUTH_STORAGE_KEY,
  AUTH_REMEMBER_KEY,
  AUTH_ACCESS_TOKEN_KEY,
  WEBADMIN_WEB_SINGLE_SESSION_GRACE_UNTIL_KEY,
] as const
/** session 쪽 잔여 키 제거(구버전 persist 등) */
const SESSION_KEYS = [AUTH_TOKEN_KEY, AUTH_STORAGE_KEY] as const

/** 회원가입 완료 플래그 제거 (로그인 성공 시 호출) */
export const clearSignupCompleted = (): void => {
  if (typeof window !== 'undefined') sessionStorage.removeItem(SIGNUP_COMPLETED_KEY)
}

/**
 * 디스크 persist가 인증된 상태인지 확인.
 * userId 전달 시 동일 계정(`user.userNo === userId`)인 경우에만 true.
 */
export const isDiskSessionAuthenticated = (userId?: number | null): boolean => {
  const raw = readAuthPersistSnapshotRaw()
  if (!raw) return false
  const slice = parseAuthPersistSliceFromRaw(raw)
  if (!slice?.isAuthenticated || !slice.refreshToken) return false
  if (userId == null) return true
  return (slice.user as { userNo?: unknown } | null)?.userNo === userId
}

/** 키만 제거 (Abort 없음). refresh 실패 직전 등 `onAuthError`/`clearAuth`와 조합할 때 사용 */
export const clearAuthStorageOnly = (): void => {
  setAccessToken(null) // _memoryAT = null
  if (typeof window === 'undefined') return
  LOCAL_KEYS.forEach((key) => localStorage.removeItem(key))
  SESSION_KEYS.forEach((key) => sessionStorage.removeItem(key))
}

/** 진행 중 API 요청 취소 + 스토리지 정리 (명시적 로그아웃 — 탭 권 탈 플래그도 해제) */
export const clearAllAuthStorage = (): void => {
  clearAuthForeignKick()
  abortAllPendingApiRequests()
  clearAuthStorageOnly()
}
