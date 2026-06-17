/**
 * AuthInit 다탭 스토리지 동기화 테스트
 *
 * 검증 범위:
 *  1. onAccessTokenStorage — setState 호출 금지 (Zustand persist bounce-back 방지).
 *     AT Zustand 동기화는 auth-storage onStorage 핸들러가 담당.
 *  2. onStorage (auth-storage) — becameAuthenticatedViaOtherTab 시 persist 병합 + 로그인과 동일 목적지 `navigateToSessionAfterCrossTabSync`
 *  3. onStorage (auth-storage) — 인증된 탭이 로그아웃 이벤트 받으면 clearAuth 호출
 */
import { act, render } from '@testing-library/react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'

import { AuthInit } from './AuthInit'

// ── helpers ──────────────────────────────────────────────────────────────────

/** auth-storage persist JSON 생성 */
const makeAuthStorageValue = (isAuthenticated: boolean) =>
  JSON.stringify({
    state: {
      isAuthenticated,
      user: isAuthenticated ? { id: '1', email: 'test@test.com', userName: '테스트' } : null,
      refreshToken: isAuthenticated ? 'rt-test' : null,
      currentClient: isAuthenticated ? { clientNo: 1, clientName: '테스트 회사' } : null,
      rememberMe: true,
      pendingReagreeTermsList: null,
    },
    version: 0,
  })

/** window 에 StorageEvent 발화 */
const fireStorageEvent = (key: string, newValue: string | null) => {
  const event = new StorageEvent('storage', { key, newValue, storageArea: localStorage })
  act(() => window.dispatchEvent(event))
}

// ── mock ─────────────────────────────────────────────────────────────────────

const mockNavigate = jest.fn()
const mockSetAccessToken = jest.fn()
const mockAuthStoreSetState = jest.fn()
const mockClearAuth = jest.fn()
const mockShowAlert = jest.fn().mockResolvedValue(undefined)
const mockParseAuthPersistSliceFromRaw = jest.fn()
const mockIsAuthForeignKickedInThisTab = jest.fn(() => false)
const mockNavigateToSessionAfterCrossTabSync = jest.fn()

/** 스토어 스냅샷( setState(함수) 가 반영되도록 getState·setState 를 직접 구현) */
const createStoreSnapshot = () => ({
  isAuthenticated: false,
  user: null as { id: string; email: string; userName: string; role?: string } | null,
  currentClient: null as { clientNo: number; clientName: string } | null,
  refreshToken: null as string | null,
  accessToken: null as string | null,
  rememberMe: true,
  authEpoch: 0,
  pendingReagreeTermsList: null as unknown[] | null,
  pendingClientList: null as unknown[] | null,
})

let _authStore = createStoreSnapshot()

const mockRouterState = { location: { pathname: '/event/list' } }
jest.mock('@/app/router/router', () => ({
  router: {
    navigate: (...args: unknown[]) => mockNavigate(...args),
    get state() { return mockRouterState },
  },
}))

jest.mock('@/features/auth/authSessionNavigation', () => ({
  navigateToSessionAfterCrossTabSync: (...args: unknown[]) =>
    mockNavigateToSessionAfterCrossTabSync(...args),
}))

jest.mock('@/entities/auth/store', () => ({
  useAuthStore: {
    getState: () => ({ ..._authStore, clearAuth: mockClearAuth }),
    setState: (arg: object | ((s: typeof _authStore) => object)) => {
      mockAuthStoreSetState(arg)
      if (typeof arg === 'function') {
        const next = arg({ ..._authStore })
        _authStore = { ..._authStore, ...next }
        return
      }
      _authStore = { ..._authStore, ...arg }
    },
    persist: {
      hasHydrated: () => true, // 즉시 hydrated 처리
      onFinishHydration: jest.fn(() => () => {}),
    },
  },
}))

const mockHandleCancel = jest.fn()
jest.mock('@/shared/hooks/useAlert', () => ({
  useAlertStore: {
    getState: () => ({ showAlert: mockShowAlert, handleCancel: mockHandleCancel }),
  },
}))

const mockRemoveQueries = jest.fn()
jest.mock('@/shared/config/query-client', () => ({
  queryClient: { removeQueries: (...args: unknown[]) => mockRemoveQueries(...args) },
}))

jest.mock('@/shared/lib/auth/errorUiCoalesce', () => ({
  checkAndMarkAuthErrorUi: jest.fn(() => false),
}))

jest.mock('@/shared/lib/auth/storage', () => ({
  AUTH_ACCESS_TOKEN_KEY: 'auth-access-token',
  AUTH_STORAGE_KEY: 'auth-storage',
  isAuthForeignKickedInThisTab: (...args: unknown[]) =>
    mockIsAuthForeignKickedInThisTab(...args as []),
  parseAuthPersistSliceFromRaw: (...args: unknown[]) =>
    mockParseAuthPersistSliceFromRaw(...args),
  setAccessToken: (...args: unknown[]) => mockSetAccessToken(...args),
  withPersistWriteSuppressed: (fn: () => void) => fn(),
}))

// ── 공통 렌더 ────────────────────────────────────────────────────────────────

const renderAuthInit = () => render(<AuthInit><div>child</div></AuthInit>)

// ── 테스트 ───────────────────────────────────────────────────────────────────

describe('AuthInit — onAccessTokenStorage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    _authStore = createStoreSnapshot()
    localStorage.clear()
    mockIsAuthForeignKickedInThisTab.mockReturnValue(false)
  })

  it('[버그 방지] 미인증 탭에서 auth-access-token 이벤트 수신 시 setState를 호출하지 않는다', () => {
    _authStore = createStoreSnapshot()
    _authStore.isAuthenticated = false
    /**
     * 버그 재현 시나리오:
     * 두 탭 모두 로그아웃 → 한 탭에서 로그인 → auth-access-token 기록
     * → 미인증 탭의 onAccessTokenStorage 가 setState 호출
     * → Zustand persist 가 auth-storage 를 {isAuthenticated: false} 로 재기록
     * → 로그인 탭이 이를 "로그아웃 이벤트"로 수신 → clearAuth() → 요청 취소
     */
    renderAuthInit()
    jest.clearAllMocks() // hydration 과정의 setState 콜 제거

    fireStorageEvent('auth-access-token', 'new-access-token-from-other-tab')

    // setAccessToken (메모리만 — 디스크 재기록 금지)
    expect(mockSetAccessToken).toHaveBeenCalledWith('new-access-token-from-other-tab', {
      skipLocalStorage: true,
    })
    // setState: **호출되지 않아야 함** — persist 재기록 방지
    expect(mockAuthStoreSetState).not.toHaveBeenCalledWith(
      expect.objectContaining({ accessToken: 'new-access-token-from-other-tab' })
    )
  })

  it('[bounce-back 방지] 인증된 탭에서도 auth-access-token 이벤트 시 setState를 호출하지 않는다', () => {
    /**
     * setState를 호출하면 Zustand persist가 현재 탭 상태(구 clientNo 포함)를
     * auth-storage에 재기록 → 조직 전환 탭의 새 clientNo를 덮어쓰는 bounce-back 발생.
     * AT Zustand 동기화는 auth-storage onStorage 핸들러가 담당.
     */
    _authStore = createStoreSnapshot()
    _authStore.isAuthenticated = true
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-access-token', 'refreshed-token')

    expect(mockSetAccessToken).toHaveBeenCalledWith('refreshed-token', { skipLocalStorage: true })
    expect(mockAuthStoreSetState).not.toHaveBeenCalled()
  })

  it('[버그 방지] 미인증 탭에서 auth-access-token 제거 이벤트 수신 시 setState를 호출하지 않는다', () => {
    _authStore = createStoreSnapshot()
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-access-token', null)

    // skipLocalStorage=true 로 메모리만 정리
    expect(mockSetAccessToken).toHaveBeenCalledWith(null, { skipLocalStorage: true })
    expect(mockAuthStoreSetState).not.toHaveBeenCalled()
  })

  it('[bounce-back 방지] 인증된 탭에서 auth-access-token 제거 이벤트 시에도 setState를 호출하지 않는다', () => {
    /**
     * AT 제거도 auth-storage 핸들러가 담당 (clearAuth → auth-storage 제거 →
     * onStorage → clearAuth/logout). setState 생략으로 persist 재기록 방지.
     */
    _authStore = createStoreSnapshot()
    _authStore.isAuthenticated = true
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-access-token', null)

    expect(mockSetAccessToken).toHaveBeenCalledWith(null, { skipLocalStorage: true })
    expect(mockAuthStoreSetState).not.toHaveBeenCalled()
  })

  it('foreignKick 상태이면 auth-access-token 이벤트를 무시한다', () => {
    _authStore = createStoreSnapshot()
    mockIsAuthForeignKickedInThisTab.mockReturnValue(true)
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-access-token', 'some-token')

    expect(mockSetAccessToken).not.toHaveBeenCalled()
    expect(mockAuthStoreSetState).not.toHaveBeenCalled()
  })

  it('auth-access-token 빈 문자열은 처리하지 않는다 (무시)', () => {
    _authStore = createStoreSnapshot()
    _authStore.isAuthenticated = true
    renderAuthInit()
    jest.clearAllMocks()

    // newValue='' 는 null 분기와 달리 아무것도 안 해야 함 — null 또는 '' 모두 "제거" 처리
    // 실제 코드에서는 v.length > 0 이 false → null 분기로 처리됨
    fireStorageEvent('auth-access-token', '')

    expect(mockSetAccessToken).toHaveBeenCalledWith(null, { skipLocalStorage: true })
  })
})

describe('AuthInit — onStorage (auth-storage)', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    _authStore = createStoreSnapshot()
    localStorage.clear()
    mockIsAuthForeignKickedInThisTab.mockReturnValue(false)
    mockParseAuthPersistSliceFromRaw.mockReturnValue(null)
  })

  it('미인증 탭이 인증된 auth-storage 이벤트를 받으면 persist를 병합하고 세션 목적지 동기화를 호출한다', () => {
    /**
     * 2026-04: reload 대신 Zustand 병합 + `navigateToSessionAfterCrossTabSync` — 로그인 직후와 동일
     * (U → access, 그 외 → event/list, 약관·회사미선택 분기). 확인 대기로 인한 막힘·access 고정 이슈 방지.
     */
    _authStore.isAuthenticated = false
    mockParseAuthPersistSliceFromRaw.mockReturnValue({
      isAuthenticated: true,
      user: { id: '2', email: 'other@test.com', userName: '다른유저', role: 'A' },
      refreshToken: 'rt-other',
      currentClient: { clientNo: 2, clientName: '다른회사' },
      rememberMe: true,
      pendingReagreeTermsList: null,
    })
    localStorage.setItem('auth-access-token', 'at-from-disk')

    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-storage', makeAuthStorageValue(true))

    expect(mockAuthStoreSetState).toHaveBeenCalled()
    expect(mockRemoveQueries).toHaveBeenCalledWith({ queryKey: ME_QUERY_KEY })
    expect(mockNavigateToSessionAfterCrossTabSync).toHaveBeenCalled()
  })

  it('인증된 탭이 다른 탭의 접속 회사 변경 storage를 병합하면 ME 쿼리 캐시를 제거한다', () => {
    _authStore.isAuthenticated = true
    _authStore.user = { id: '1', email: 'test@test.com', userName: '테스트' }
    _authStore.currentClient = { clientNo: 1, clientName: '회사A' }
    mockParseAuthPersistSliceFromRaw.mockReturnValue({
      isAuthenticated: true,
      user: { id: '1', email: 'test@test.com', userName: '테스트' },
      refreshToken: 'rt-test',
      currentClient: { clientNo: 2, clientName: '회사B' },
      rememberMe: true,
      pendingReagreeTermsList: null,
    })
    localStorage.setItem('auth-access-token', 'at-from-disk')

    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-storage', makeAuthStorageValue(true))

    expect(mockRemoveQueries).toHaveBeenCalledWith({ queryKey: ME_QUERY_KEY })
    expect(mockNavigateToSessionAfterCrossTabSync).toHaveBeenCalled()
  })

  it('인증된 탭이 auth-storage = null (로그아웃 이벤트)를 받으면 clearAuth를 호출한다', () => {
    _authStore.isAuthenticated = true
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-storage', null)

    expect(mockClearAuth).toHaveBeenCalled()
  })

  it('미인증 탭이 auth-storage = null 이벤트를 받으면 무시한다 (ping-pong 방지)', () => {
    _authStore.isAuthenticated = false
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('auth-storage', null)

    expect(mockClearAuth).not.toHaveBeenCalled()
  })

  it('관련 없는 key 의 storage 이벤트는 무시한다', () => {
    renderAuthInit()
    jest.clearAllMocks()

    fireStorageEvent('some-other-key', 'value')

    expect(mockClearAuth).not.toHaveBeenCalled()
    expect(mockSetAccessToken).not.toHaveBeenCalled()
  })

  it('[pathname 패턴] 로그아웃 이벤트 시 router.state.location.pathname 기준으로 리다이렉트한다', async () => {
    // window.location.pathname 대신 router.state.location.pathname 사용 검증
    // navigate 전환 중에는 window.location이 라우터 상태와 불일치할 수 있음 (NotificationInit 동일 패턴)
    _authStore.isAuthenticated = true
    mockRouterState.location.pathname = '/event/schedule/list'

    renderAuthInit()
    jest.clearAllMocks()

    await act(async () => {
      fireStorageEvent('auth-storage', null)
    })

    expect(mockClearAuth).toHaveBeenCalled()
    // '/' 가 아닌 경로이므로 navigate 호출됨
    expect(mockNavigate).toHaveBeenCalledWith({ to: '/' })
  })

  it('[pathname 패턴] 이미 루트(/)인 경우 navigate를 호출하지 않는다', async () => {
    _authStore.isAuthenticated = true
    mockRouterState.location.pathname = '/'

    renderAuthInit()
    jest.clearAllMocks()

    await act(async () => {
      fireStorageEvent('auth-storage', null)
    })

    expect(mockClearAuth).toHaveBeenCalled()
    expect(mockNavigate).not.toHaveBeenCalled()
  })
})
