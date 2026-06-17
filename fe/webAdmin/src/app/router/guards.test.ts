/**
 * 라우트 가드 테스트 (app/router/guards.ts)
 *
 * env.DEV = process.env.NODE_ENV !== 'production'
 * Jest에서는 NODE_ENV='test' → DEV=true → GUARDS_DISABLED=true가 되므로
 * env 모듈을 모킹해서 DEV=false(프로덕션 동작)로 강제
 */
import { redirect } from '@tanstack/react-router'

import { useAuthStore } from '@/entities/auth/store'

import { authenticatedLayoutGuard, authGuard, guestGuard, permissionGuard } from './guards'

// ── 모킹 ────────────────────────────────────────────────────────────────────

jest.mock('@tanstack/react-router', () => ({
  redirect: jest.fn((opts) => {
    const err = new Error(`redirect:${opts.to}`)
    Object.assign(err, opts)
    return err
  }),
}))

// GUARDS_DISABLED=false로 강제 (DEV=false, VITE_DISABLE_GUARDS=false)
jest.mock('@/shared/config/env', () => ({
  env: {
    get DEV() {
      return false
    },
    get VITE_DISABLE_GUARDS() {
      return false
    },
  },
  ENV: { IS_DEV: false, API_BASE_URL: 'http://localhost:9999', APP_PLATFORM: 'web' },
}))

jest.mock('@/shared/lib/auth/storage', () => ({
  AUTH_STORAGE_KEY: 'auth-storage',
  isAuthForeignKickedInThisTab: jest.fn(() => false),
  readAuthPersistSnapshotRaw: jest.fn(() => null),
  getRefreshTokenFromAuthPersist: jest.fn(() => null),
  parseAuthPersistSliceFromRaw: jest.fn(() => null),
  authPersistWebStorage: {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
  getAccessToken: jest.fn(() => null),
  setAccessToken: jest.fn(),
  setAuthRemember: jest.fn(),
  clearAllAuthStorage: jest.fn(),
}))

const mockRedirect = redirect as jest.Mock

const resetStore = (overrides = {}) => {
  useAuthStore.setState({
    user: null,
    refreshToken: null,
    isAuthenticated: false,
    currentClient: null,
    rememberMe: true,
    authReady: false,
    pendingReagreeTermsList: null,
    ...overrides,
  })
}

describe('authGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  it('미인증 상태면 / 로 redirect를 throw한다', () => {
    resetStore({ isAuthenticated: false })
    expect(() => authGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ to: '/' }))
  })

  it('인증된 상태면 아무것도 throw하지 않는다', () => {
    resetStore({ isAuthenticated: true })
    expect(() => authGuard()).not.toThrow()
  })
})

describe('authenticatedLayoutGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  it('미인증이면 / 로 redirect한다', () => {
    resetStore({ isAuthenticated: false })
    expect(() => authenticatedLayoutGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ to: '/' }))
  })

  it('인증됐지만 currentClient가 없으면 /auth/select-client 로 redirect한다', () => {
    resetStore({ isAuthenticated: true, currentClient: null })
    expect(() => authenticatedLayoutGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/select-client' })
    )
  })

  it('인증 + currentClient 있으면 통과한다', () => {
    resetStore({ isAuthenticated: true, currentClient: { clientNo: 1, clientName: '회사' } })
    expect(() => authenticatedLayoutGuard()).not.toThrow()
  })

  it('U(일반) 역할은 currentClient가 있어도 /auth/result/$variant 로 redirect한다', () => {
    resetStore({
      isAuthenticated: true,
      currentClient: { clientNo: 1, clientName: '회사' },
      user: {
        userNo: 1,
        userClientNo: 1,
        userCode: 'U001',
        email: 'u@b.com',
        userName: '일반',
        userRole: 'U',
      },
    })
    expect(() => authenticatedLayoutGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/result/$variant', params: { variant: 'access' } })
    )
  })

  it('재동의 대기(pendingReagreeTermsList) 중이면 currentClient가 있어도 /auth/terms-reagree 로 redirect한다', () => {
    resetStore({
      isAuthenticated: true,
      currentClient: { clientNo: 1, clientName: '회사' },
      pendingReagreeTermsList: [
        {
          termsNo: 1,
          termsCode: 'PERSONAL_INFO',
          termsName: '개인정보',
          version: '1',
          requiredYn: 'Y',
          contentYn: 'Y',
        },
      ],
    })
    expect(() => authenticatedLayoutGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/terms-reagree' })
    )
  })
})

describe('guestGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  it('비로그인 상태면 아무것도 throw하지 않는다', () => {
    resetStore({ isAuthenticated: false })
    expect(() => guestGuard()).not.toThrow()
  })

  it('로그인 + currentClient 있으면 /event/list 로 redirect한다', () => {
    resetStore({ isAuthenticated: true, currentClient: { clientNo: 1, clientName: '회사' } })
    expect(() => guestGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ to: '/event/list' }))
  })

  it('로그인 + currentClient + U(일반) 역할이면 /auth/result/$variant 로 redirect한다', () => {
    resetStore({
      isAuthenticated: true,
      currentClient: { clientNo: 1, clientName: '회사' },
      user: {
        userNo: 1,
        userClientNo: 1,
        userCode: 'U001',
        email: 'u@b.com',
        userName: '일반',
        userRole: 'U',
      },
    })
    expect(() => guestGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/result/$variant', params: { variant: 'access' } })
    )
  })

  it('로그인 + currentClient 없으면 /auth/select-client 로 redirect한다', () => {
    resetStore({ isAuthenticated: true, currentClient: null })
    expect(() => guestGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/select-client' })
    )
  })

  it('로그인 + 재동의 대기 중이면 /auth/terms-reagree 로 redirect한다', () => {
    resetStore({
      isAuthenticated: true,
      currentClient: { clientNo: 1, clientName: '회사' },
      pendingReagreeTermsList: [
        {
          termsNo: 1,
          termsCode: 'PERSONAL_INFO',
          termsName: '개인정보',
          version: '1',
          requiredYn: 'Y',
          contentYn: 'Y',
        },
      ],
    })
    expect(() => guestGuard()).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(
      expect.objectContaining({ to: '/auth/terms-reagree' })
    )
  })
})

describe('permissionGuard', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  it('user가 없으면 / 로 redirect한다', () => {
    resetStore({ user: null })
    expect(() => permissionGuard(['events:read'])).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ to: '/' }))
  })

  it('O(대표)는 모든 권한 요구를 통과한다', () => {
    resetStore({
      user: {
        userNo: 1,
        userClientNo: 1,
        userCode: 'U001',
        email: 'a@b.com',
        userName: '대표',
        userRole: 'O',
      },
    })
    expect(() => permissionGuard(['events:manage', 'system:manage'])).not.toThrow()
  })

  it('권한이 없으면 /error/403 으로 redirect한다', () => {
    resetStore({
      user: {
        userNo: 1,
        userClientNo: 1,
        userCode: 'U001',
        email: 'a@b.com',
        userName: '유저',
        userRole: 'U',
      },
    })
    expect(() => permissionGuard(['system:manage'])).toThrow()
    expect(mockRedirect).toHaveBeenCalledWith(expect.objectContaining({ to: '/error/403' }))
  })

  it('A(관리자)는 events:manage를 통과한다', () => {
    resetStore({
      user: {
        userNo: 1,
        userClientNo: 1,
        userCode: 'U001',
        email: 'a@b.com',
        userName: '관리자',
        userRole: 'A',
      },
    })
    expect(() => permissionGuard(['events:manage'])).not.toThrow()
  })
})
