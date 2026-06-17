/**
 * 권한 체크 훅 테스트 (entities/auth/usePermissions.ts)
 */
import type { UserRoleCode } from '@repo/api/auth'
import { act, renderHook } from '@testing-library/react'

import { PERMISSIONS } from '@/shared/constants/permissions'

import { useAuthStore } from './store'
import { usePermissions } from './usePermissions'

jest.mock('@/shared/lib/auth/storage', () => ({
  AUTH_STORAGE_KEY: 'auth-storage',
  getRefreshTokenFromAuthPersist: jest.fn(() => null),
  parseAuthPersistSliceFromRaw: jest.fn(() => null),
  getAccessToken: jest.fn(() => null),
  setAccessToken: jest.fn(),
  setAuthRemember: jest.fn(),
  clearAllAuthStorage: jest.fn(),
  authPersistWebStorage: {
    getItem: jest.fn(() => null),
    setItem: jest.fn(),
    removeItem: jest.fn(),
  },
  readAuthPersistSnapshotRaw: jest.fn(() => null),
}))

const makeUser = (userRole: UserRoleCode) => ({
  userNo: 1,
  userClientNo: 1,
  userCode: 'USER_001',
  email: 'test@test.com',
  userName: '테스트',
  userRole,
})

const resetStore = () => {
  act(() => {
    useAuthStore.setState({ user: null })
  })
}

describe('usePermissions', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    resetStore()
  })

  // ── null user 케이스 ─────────────────────────────────────────────────────────

  it('user가 없으면 모든 권한 조회가 false다', () => {
    const { result } = renderHook(() => usePermissions())
    expect(result.current.hasPermission(PERMISSIONS.EVENTS_READ)).toBe(false)
    expect(result.current.hasRole('A')).toBe(false)
    expect(result.current.hasAnyRole(['A', 'O'])).toBe(false)
  })

  // ── OWNER ─────────────────────────────────────────────────────────────────────

  it('persist·레거시 userRole 문자열(OWNER 등)도 단일 코드로 권한 조회', () => {
    act(() => {
      useAuthStore.setState({
        user: { ...makeUser('O'), userRole: 'OWNER' as UserRoleCode },
      })
    })
    const { result } = renderHook(() => usePermissions())
    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(true)
  })

  it('OWNER는 모든 권한을 갖는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('O') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.EVENTS_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.ORGANIZATION_MANAGE)).toBe(true)
    expect(result.current.hasAllPermissions(Object.values(PERMISSIONS))).toBe(true)
  })

  // ── REPRESENTATIVE_ADMIN ─────────────────────────────────────────────────────

  it('REPRESENTATIVE_ADMIN(R)은 모든 권한을 갖는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('R') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.EVENTS_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.ORGANIZATION_MANAGE)).toBe(true)
    expect(result.current.hasAllPermissions(Object.values(PERMISSIONS))).toBe(true)
  })

  it('REPRESENTATIVE_ADMIN(R)의 권한은 ADMIN(A)보다 크다 — SYSTEM_MANAGE 포함', () => {
    const { result } = renderHook(() => usePermissions())

    // A는 SYSTEM_MANAGE 권한이 없다
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(false)

    // R은 모든 권한을 갖는다 (SYSTEM_MANAGE 포함, A와 구별되는 핵심 권한)
    act(() => {
      useAuthStore.setState({ user: makeUser('R') })
    })
    expect(result.current.hasAllPermissions(Object.values(PERMISSIONS))).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(true)
  })

  // ── ADMIN ─────────────────────────────────────────────────────────────────────

  it('ADMIN은 events:manage, schedule:manage 권한을 갖는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.EVENTS_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.SCHEDULE_MANAGE)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.CHECKINS_MANAGE)).toBe(true)
  })

  it('ADMIN은 system:manage 권한을 갖지 않는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.SYSTEM_MANAGE)).toBe(false)
  })

  // ── PARTNER ─────────────────────────────────────────────────────────────────

  it('PARTNER는 events:read, schedule:read 권한을 갖는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('P') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.EVENTS_READ)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.SCHEDULE_READ)).toBe(true)
  })

  it('PARTNER는 events:manage, organization:write 권한을 갖지 않는다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('P') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.EVENTS_MANAGE)).toBe(false)
    expect(result.current.hasPermission(PERMISSIONS.ORGANIZATION_WRITE)).toBe(false)
  })

  // ── USER ────────────────────────────────────────────────────────────────────

  it('USER는 events:read, schedule:read가 있다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('U') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasPermission(PERMISSIONS.EVENTS_READ)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.SCHEDULE_READ)).toBe(true)
    expect(result.current.hasPermission(PERMISSIONS.EVENTS_WRITE)).toBe(false)
  })

  // ── hasRole / hasAnyRole ────────────────────────────────────────────────────

  it('hasRole은 대소문자 구분 없이 비교 결과를 반환한다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasRole('A')).toBe(true)
    expect(result.current.hasRole('a')).toBe(true)
    expect(result.current.hasRole('O')).toBe(false)
  })

  it('hasAnyRole은 하나 이상이 매칭되면 true다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('P') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasAnyRole(['A', 'P'])).toBe(true)
    expect(result.current.hasAnyRole(['O', 'A'])).toBe(false)
  })

  it('hasRole - R 역할도 정상 반환된다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('R') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasRole('R')).toBe(true)
    expect(result.current.hasRole('O')).toBe(false)
    expect(result.current.hasAnyRole(['O', 'R'])).toBe(true)
    expect(result.current.hasAnyRole(['A', 'P'])).toBe(false)
  })

  // ── hasAllPermissions / hasAnyPermission ────────────────────────────────────

  it('hasAllPermissions는 모두 통과해야 true다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasAllPermissions([PERMISSIONS.EVENTS_MANAGE, PERMISSIONS.SCHEDULE_MANAGE])).toBe(true)
    expect(result.current.hasAllPermissions([PERMISSIONS.EVENTS_MANAGE, PERMISSIONS.SYSTEM_MANAGE])).toBe(false)
  })

  it('hasAnyPermission은 하나라도 맞으면 true다', () => {
    act(() => {
      useAuthStore.setState({ user: makeUser('A') })
    })
    const { result } = renderHook(() => usePermissions())

    expect(result.current.hasAnyPermission([PERMISSIONS.SYSTEM_MANAGE, PERMISSIONS.EVENTS_MANAGE])).toBe(true)
    expect(result.current.hasAnyPermission([PERMISSIONS.SYSTEM_MANAGE, PERMISSIONS.ORGANIZATION_MANAGE])).toBe(false)
  })
})
