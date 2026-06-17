/**
 * 인증 스토어 테스트 (entities/auth/store.ts)
 *
 * Zustand 스토어는 React 훅 없이 getState() 직접 호출로 검증
 */
import { useAuthStore } from './store'

jest.mock('@/shared/lib/auth/requestScope', () => ({
  abortAllPendingApiRequests: jest.fn(),
}))

jest.mock('@/shared/lib/auth/storage', () => {
  let _accessToken: string | null = null
  const _storage: Record<string, string> = {}

  const mockStorage = {
    getItem: (key: string) => _storage[key] ?? null,
    setItem: (key: string, value: string) => { _storage[key] = value },
    removeItem: (key: string) => { delete _storage[key] },
  }

  return {
    AUTH_STORAGE_KEY: 'auth-storage',
    getAccessToken: () => _accessToken,
    setAccessToken: (token: string | null) => { _accessToken = token },
    setAuthRemember: jest.fn(),
    clearAuthForeignKick: jest.fn(),
    clearAllAuthStorage: jest.fn(() => { _accessToken = null }),
    withPersistWriteSuppressed: (fn: () => void) => fn(),
    authPersistWebStorage: mockStorage,
    readAuthPersistSnapshotRaw: () => _storage['auth-storage'] ?? null,
    getRefreshTokenFromAuthPersist: () => null,
    parseAuthPersistSliceFromRaw: jest.fn(() => null),
    getSavedEmail: jest.fn(() => ''),
    setSavedEmail: jest.fn(),
  }
})

const mockUser = {
  userNo: 1,
  userClientNo: 1,
  userCode: 'USER_001',
  email: 'test@test.com',
  userName: '테스트',
  userRole: 'A' as const,
}

/** 각 테스트 전 스토어 액션은 유지, 상태값만 초기화 */
const resetStore = () => {
  useAuthStore.setState({
    user: null,
    refreshToken: null,
    isAuthenticated: false,
    currentClient: null,
    rememberMe: true,
    authEpoch: 0,
    authReady: false,
    pendingReagreeTermsList: null,
    pendingClientList: null,
  })
}

describe('useAuthStore', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  // ── 초기 상태 ──────────────────────────────────────────────────────────────

  it('초기 상태가 올바르다', () => {
    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(false)
    expect(state.user).toBeNull()
    expect(state.refreshToken).toBeNull()
    expect(state.authReady).toBe(false)
    expect(state.authEpoch).toBe(0)
  })

  // ── setAuth ────────────────────────────────────────────────────────────────

  it('setAuth 호출 후 isAuthenticated=true, authReady=true가 된다', () => {
    useAuthStore.getState().setAuth(mockUser, 'access-token', 'refresh-token', null, true)

    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(true)
    expect(state.authReady).toBe(true)
    expect(state.user).toEqual(mockUser)
    expect(state.refreshToken).toBe('refresh-token')
    expect(state.authEpoch).toBe(1)
  })

  it('setAuth에 currentClient를 전달하면 저장된다', () => {
    const client = { clientNo: 1, clientName: '테스트회사' }
    useAuthStore.getState().setAuth(mockUser, 'access', 'refresh', client)

    expect(useAuthStore.getState().currentClient).toEqual(client)
  })

  // ── clearAuth ──────────────────────────────────────────────────────────────

  it('clearAuth 호출 후 모든 상태가 초기화된다', () => {
    useAuthStore.getState().setAuth(mockUser, 'access', 'refresh', { clientNo: 1, clientName: '회사' })
    useAuthStore.getState().clearAuth()

    const state = useAuthStore.getState()
    expect(state.isAuthenticated).toBe(false)
    expect(state.user).toBeNull()
    expect(state.refreshToken).toBeNull()
    expect(state.currentClient).toBeNull()
    // clearAuth() sets authReady:true — settled unauthenticated state (docs/FRONTEND-DEVELOPMENT-GUIDE §2.2 AuthInit)
    expect(state.authReady).toBe(true)
    expect(state.pendingReagreeTermsList).toBeNull()
    expect(state.authEpoch).toBe(2)
  })

  it('setTokens는 authEpoch를 바꾸지 않는다', () => {
    useAuthStore.getState().setAuth(mockUser, 'old-access', 'old-refresh')
    const epoch = useAuthStore.getState().authEpoch
    useAuthStore.getState().setTokens('new-access', 'new-refresh')
    expect(useAuthStore.getState().authEpoch).toBe(epoch)
  })

  // ── setTokens ─────────────────────────────────────────────────────────────

  it('setTokens는 refreshToken과 authReady만 갱신한다', () => {
    useAuthStore.getState().setAuth(mockUser, 'old-access', 'old-refresh')
    useAuthStore.getState().setTokens('new-access', 'new-refresh')

    const state = useAuthStore.getState()
    expect(state.refreshToken).toBe('new-refresh')
    expect(state.authReady).toBe(true)
    // user는 그대로
    expect(state.user).toEqual(mockUser)
  })

  // ── updateUser ────────────────────────────────────────────────────────────

  it('updateUser는 user 필드를 부분 업데이트한다', () => {
    useAuthStore.getState().setAuth(mockUser, 'access', 'refresh')
    useAuthStore.getState().updateUser({ userName: '변경된이름' })

    const state = useAuthStore.getState()
    expect(state.user?.userName).toBe('변경된이름')
    expect(state.user?.email).toBe('test@test.com')
  })

  it('user가 null일 때 updateUser를 호출하면 null 유지', () => {
    useAuthStore.getState().updateUser({ userName: '이름' })
    expect(useAuthStore.getState().user).toBeNull()
  })

  // ── setPendingReagreeTerms ────────────────────────────────────────────────

  it('setPendingReagreeTerms로 약관 재동의 목록을 설정한다', () => {
    const terms = [{ termsNo: 1, termsCode: 'SERVICE', termsName: '이용약관', version: '1.0', requiredYn: 'Y', contentYn: 'N' }]
    useAuthStore.getState().setPendingReagreeTerms(terms)

    expect(useAuthStore.getState().pendingReagreeTermsList).toEqual(terms)
  })

  it('setPendingReagreeTerms(null)로 목록을 초기화한다', () => {
    useAuthStore.getState().setPendingReagreeTerms([{ termsNo: 1, termsCode: 'SERVICE', termsName: '이용약관', version: '1.0', requiredYn: 'Y', contentYn: 'N' }])
    useAuthStore.getState().setPendingReagreeTerms(null)

    expect(useAuthStore.getState().pendingReagreeTermsList).toBeNull()
  })

  // ── syncFromMe ────────────────────────────────────────────────────────────

  it('syncFromMe는 user와 currentClient를 동기화한다 (토큰 유지)', () => {
    useAuthStore.getState().setAuth(mockUser, 'access', 'refresh', { clientNo: 1, clientName: '구회사' })

    const ctx = {
      currentUser: {
        userNo: 1,
        userClientNo: 2,
        userCode: 'USER_001',
        email: 'updated@test.com',
        userName: '업데이트된이름',
        userRole: 'A' as const,
      },
      currentClient: { clientNo: 2, clientCode: 'CLIENT_001', clientName: '신회사' },
      clientList: [],
    }
    useAuthStore.getState().syncFromMe(ctx)

    const state = useAuthStore.getState()
    expect(state.currentClient?.clientNo).toBe(2)
    expect(state.currentClient?.clientName).toBe('신회사')
    // 토큰은 유지
    expect(state.refreshToken).toBe('refresh')
  })
})
