/**
 * useLogin / applySelectClientSuccess / applySwitchClientSuccess 테스트
 */
jest.mock('@/features/auth/authSessionNavigation', () => ({
  navigateAfterLoginByRole: jest.fn(
    (role: 'O' | 'R' | 'A' | 'U' | 'P', navigate: (opts: unknown) => void) => {
      if (role === 'U') {
        navigate({ to: '/auth/result/$variant', params: { variant: 'access' } })
        return
      }
      navigate({ to: '/event/list' })
    }
  ),
  navigateToSessionAfterCrossTabSync: jest.fn(),
}))

import { BIZ_ERROR_CODES } from '@repo/api'
import type { LoginStepResponseV1 } from '@repo/api/auth'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { renderHook, waitFor } from '@testing-library/react'
import type { ReactNode } from 'react'

import { clearAuthForeignKick } from '@/shared/lib/auth/storage'

import { applySelectClientSuccess, applySwitchClientSuccess } from './applyAuthSession'
import { useLogin } from './useLogin'

// withSwitchClientLock — 테스트에서는 락 없이 즉시 실행
jest.mock('@/shared/lib/auth/withLock', () => ({
  withSwitchClientLock: <T,>(fn: () => Promise<T>) => fn(),
}))
const mockNavigate = jest.fn()
const mockSetAuth = jest.fn()
const mockSetPendingReagreeTerms = jest.fn()

jest.mock('@tanstack/react-router', () => ({
  useNavigate: () => mockNavigate,
}))

const mockSetPendingClientList = jest.fn()
const mockSetTokens = jest.fn()

jest.mock('@/entities/auth/store', () => {
  const { setAccessToken } = jest.requireActual<typeof import('@/shared/lib/auth/storage')>('@/shared/lib/auth/storage')
  const st = { refreshToken: 'prev-rt' as string | null }
  const setStateImpl = (arg: object | ((s: { refreshToken: string | null }) => object)) => {
    const patch =
      typeof arg === 'function' ? arg({ refreshToken: st.refreshToken }) : arg
    if (patch && typeof patch === 'object') {
      if ('refreshToken' in patch) st.refreshToken = patch.refreshToken as string | null
      if ('accessToken' in patch && patch.accessToken !== undefined) {
        setAccessToken(patch.accessToken as string | null)
      }
    }
  }
  const getStateImpl = () => ({
    setAuth: mockSetAuth,
    get refreshToken() {
      return st.refreshToken
    },
    setTokens: (at: string, rt: string) => {
      mockSetTokens(at, rt)
      st.refreshToken = rt
      setAccessToken(at)
    },
    setPendingReagreeTerms: mockSetPendingReagreeTerms,
    setPendingClientList: mockSetPendingClientList,
    authEpoch: 1,
  })
  return {
    useAuthStore: Object.assign(
      (fn: (s: unknown) => unknown) => fn({ setAuth: mockSetAuth }),
      {
        getState: getStateImpl,
        setState: setStateImpl,
      }
    ),
  }
})

jest.mock('@/shared/lib/auth/storage', () => {
  const actual = jest.requireActual<typeof import('@/shared/lib/auth/storage')>('@/shared/lib/auth/storage')
  return {
    ...actual,
    clearAuthForeignKick: jest.fn(() => {
      actual.clearAuthForeignKick()
    }),
  }
})

jest.mock('@repo/api/auth', () => ({
  login: jest.fn(),
  selectClient: jest.fn(),
  switchClient: jest.fn(),
  logout: jest.fn(),
  getUserContext: jest.fn(),
  // useLogin / applySwitchClientSuccess가 stepData 형태 판별에 사용하는 type guard들
  // mock 누락 시 "is not a function" 에러로 사전 실패가 발생
  isLoginCompleteStepData: jest.fn(
    (data: unknown) =>
      typeof data === 'object' &&
      data !== null &&
      'userNo' in data &&
      'email' in data &&
      'clientNo' in data &&
      'userRole' in data
  ),
  isClientSelectStepData: jest.fn(
    (data: unknown) =>
      typeof data === 'object' &&
      data !== null &&
      'clientList' in data &&
      Array.isArray((data as { clientList?: unknown }).clientList)
  ),
}))

jest.mock('@/features/auth/refreshAuthContext', () => ({
  refreshAuthContextFromServer: jest.fn().mockResolvedValue(undefined),
}))

const { login: mockLogin } = jest.requireMock('@repo/api/auth')

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { mutations: { retry: false } },
  })
  return ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

/** 로그인 완료 응답 헬퍼 (webAdmin은 stepNo 미사용) */
const makeStep99Response = (overrides?: Record<string, unknown>): LoginStepResponseV1 =>
  ({
    stepData: {
      userNo: 1,
      userCode: 'U001',
      email: 'test@test.com',
      userName: '테스트',
      userClientNo: 1,
      clientNo: 1,
      clientCode: 'C001',
      clientName: '회사',
      userRole: 'A',
      ...overrides,
    },
    accessToken: 'access',
    refreshToken: 'refresh',
    expiresInSeconds: 3600,
    issuedAt: new Date().toISOString(),
  }) as LoginStepResponseV1

describe('applySelectClientSuccess', () => {
  beforeEach(() => {
    jest.clearAllMocks()
  })

  it('setAuth를 호출하고 권한이 USER가 아니면 /event/list로 이동한다', async () => {
    const navigate = jest.fn()

    await applySelectClientSuccess(
      {
        stepData: {
          userNo: 1,
          userCode: 'U001',
          email: 'a@b.com',
          userName: '홍길동',
          userClientNo: 1,
          clientNo: 1,
          clientCode: 'C001',
          clientName: '테스트',
          userRole: 'A',
        },
        accessToken: 'tok',
        refreshToken: 'ref',
        expiresInSeconds: 3600,
        issuedAt: new Date().toISOString(),
      },
      navigate
    )

    expect(mockSetAuth).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith({ to: '/event/list' })
  })

  it('userRole이 USER면 /auth/result/access로 이동한다', async () => {
    const navigate = jest.fn()

    await applySelectClientSuccess(
      {
        stepData: {
          userNo: 1,
          userCode: 'U001',
          email: 'a@b.com',
          userName: '홍길동',
          userClientNo: 1,
          clientNo: 1,
          clientCode: 'C001',
          clientName: '테스트',
          userRole: 'U',
        },
        accessToken: 'tok',
        refreshToken: 'ref',
        expiresInSeconds: 3600,
        issuedAt: new Date().toISOString(),
      },
      navigate
    )

    expect(navigate).toHaveBeenCalledWith({
      to: '/auth/result/$variant',
      params: { variant: 'access' },
    })
  })
})

describe('useLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    ;(mockLogin as jest.Mock).mockResolvedValue(makeStep99Response())
  })

  it('mutationFn은 login(email, password)를 호출한다', async () => {
    const { result } = renderHook(() => useLogin(), {
      wrapper: createWrapper(),
    })

    const params = { email: 'user@test.com', password: 'pw123', rememberMe: true }
    await result.current.mutateAsync(params)

    expect(mockLogin).toHaveBeenCalledWith('user@test.com', 'pw123')
  })

  it('로그인 성공 시 setAuth와 navigate가 호출된다', async () => {
    const { result } = renderHook(() => useLogin(), {
      wrapper: createWrapper(),
    })

    const params = { email: 'user@test.com', password: 'pw123', rememberMe: true }
    await result.current.mutateAsync(params)

    await waitFor(() => {
      expect(clearAuthForeignKick).toHaveBeenCalled()
      expect(mockSetAuth).toHaveBeenCalled()
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/event/list' })
    })
  })

  it('tempToken+clientList(회사 선택)일 때 select-client로 이동한다', async () => {
    ;(mockLogin as jest.Mock).mockResolvedValue({
      stepData: { clientList: [] },
      tempToken: 'temp-access',
    })

    const { result } = renderHook(() => useLogin(), {
      wrapper: createWrapper(),
    })

    const params = { email: 'user@test.com', password: 'pw123', rememberMe: false }
    await result.current.mutateAsync(params)

    await waitFor(() => {
      expect(mockNavigate).toHaveBeenCalledWith({ to: '/auth/select-client' })
    })
  })
})

const mockGetUserContext = jest.requireMock<typeof import('@repo/api/auth')>('@repo/api/auth').getUserContext as jest.Mock

/** getUserContext 응답 헬퍼 */
const makeUserContextResponse = (overrides?: Record<string, unknown>) => ({
  currentUser: {
    userNo: 10,
    userClientNo: 2,
    userCode: 'U010',
    email: 'ctx@test.com',
    userName: '컨텍스트유저',
    userRole: 'ADMIN',
    orgnzName: '개발팀',
    orgnzFullName: '회사/개발팀',
    ...overrides,
  },
  currentClient: { clientNo: 2, clientCode: 'C002', clientName: '새회사' },
  clientList: [{ clientNo: 2, clientCode: 'C002', clientName: '새회사', current: true }],
})

describe('applySwitchClientSuccess', () => {
  const resetStoreRt = () => {
    const store = jest.requireMock<{ useAuthStore: { setState: (p: unknown) => void } }>(
      '@/entities/auth/store'
    ).useAuthStore
    store.setState({ refreshToken: 'prev-rt' })
  }

  beforeEach(() => {
    jest.clearAllMocks()
    resetStoreRt()
    mockGetUserContext.mockResolvedValue(makeUserContextResponse())
  })

  it('getUserContext 반환값의 user로 단일 setAuth를 호출한다 (stepData user 아님)', async () => {
    const navigate = jest.fn()

    await applySwitchClientSuccess(
      makeStep99Response({ userName: 'stepData유저', userRole: 'USER' }),
      navigate
    )

    expect(mockGetUserContext).toHaveBeenCalledTimes(1)
    expect(mockSetAuth).toHaveBeenCalledTimes(1)

    const [user] = mockSetAuth.mock.calls[0]
    // getUserContext 데이터 기준 (stepData 아님)
    expect(user.userName).toBe('컨텍스트유저')
    expect(user.email).toBe('ctx@test.com')
    expect(user.orgnzName).toBe('개발팀')
    expect(user.orgnzFullName).toBe('회사/개발팀')
  })

  it('termsReagreeRequired 시 /auth/terms-reagree로 이동한다', async () => {
    const navigate = jest.fn()

    await applySwitchClientSuccess(
      makeStep99Response({ termsReagreeRequired: true, reagreeTermsList: [{ termsNo: 1 }] }),
      navigate
    )

    expect(mockSetPendingReagreeTerms).toHaveBeenCalledWith([{ termsNo: 1 }])
    expect(navigate).toHaveBeenCalledWith({ to: '/auth/terms-reagree' })
    expect(navigate).not.toHaveBeenCalledWith({ to: '/event/list' })
  })

  it('termsReagreeRequired 없으면 /event/list로 이동한다', async () => {
    const navigate = jest.fn()

    await applySwitchClientSuccess(makeStep99Response(), navigate)

    expect(mockSetPendingReagreeTerms).toHaveBeenCalledWith(null)
    expect(navigate).toHaveBeenCalledWith({ to: '/event/list' })
  })

  it('currentClient를 getUserContext 응답에서 가져온다', async () => {
    const navigate = jest.fn()

    await applySwitchClientSuccess(makeStep99Response(), navigate)

    const [, , , currentClient] = mockSetAuth.mock.calls[0]
    expect(currentClient).toEqual({ clientNo: 2, clientName: '새회사' })
  })

  it('setTokens(at, rt)를 getUserContext 전에 호출하여 RT 갱신 타이밍 갭을 방지한다', async () => {
    const callOrder: string[] = []
    mockSetTokens.mockImplementation(() => { callOrder.push('setTokens') })
    mockGetUserContext.mockImplementation(() => {
      callOrder.push('getUserContext')
      return Promise.resolve(makeUserContextResponse())
    })

    const navigate = jest.fn()
    await applySwitchClientSuccess(makeStep99Response(), navigate)

    expect(mockSetTokens).toHaveBeenCalledWith('access', 'refresh')
    expect(callOrder).toEqual(['setTokens', 'getUserContext'])
  })

  it('getUserContext가 레이트리밋으로 두 번 실패했다가 성공하면 백오프 후 setAuth가 호출된다', async () => {
    jest.useFakeTimers()
    let n = 0
    mockGetUserContext.mockImplementation(() => {
      n += 1
      if (n < 3) {
        return Promise.reject(Object.assign(new Error('rl'), { code: BIZ_ERROR_CODES.TOO_MANY_REQUESTS }))
      }
      return Promise.resolve(makeUserContextResponse())
    })

    const navigate = jest.fn()
    const p = applySwitchClientSuccess(makeStep99Response(), navigate)
    await jest.advanceTimersByTimeAsync(1_000)
    await jest.advanceTimersByTimeAsync(2_000)
    await p

    expect(mockGetUserContext).toHaveBeenCalledTimes(3)
    expect(mockSetAuth).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith({ to: '/event/list' })
    jest.useRealTimers()
  })

  it('getUserContext가 비레이트리밋으로 실패하면 LoginComplete stepData로 setAuth·이동한다', async () => {
    mockGetUserContext.mockRejectedValue(Object.assign(new Error('ctx fail'), { code: 500 }))

    const navigate = jest.fn()
    await applySwitchClientSuccess(makeStep99Response(), navigate)

    expect(mockGetUserContext).toHaveBeenCalledTimes(1)
    expect(mockSetAuth).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith({ to: '/event/list' })
  })

  it('getUserContext가 레이트리밋만 5회면 stepData로 setAuth·이동한다', async () => {
    jest.useFakeTimers()
    mockGetUserContext.mockRejectedValue(Object.assign(new Error('rl'), { code: BIZ_ERROR_CODES.TOO_MANY_REQUESTS }))

    const navigate = jest.fn()
    const p = applySwitchClientSuccess(makeStep99Response(), navigate)
    await jest.advanceTimersByTimeAsync(15_000)
    await p

    expect(mockGetUserContext).toHaveBeenCalledTimes(5)
    expect(mockSetAuth).toHaveBeenCalledTimes(1)
    expect(navigate).toHaveBeenCalledWith({ to: '/event/list' })
    jest.useRealTimers()
  })

  it('getUserContext 동안 다른 전환이 AT를 덮어쓰면 setAuth를 호출하지 않는다 (stale guard)', async () => {
    const { setAccessToken: realSetAccessToken } = jest.requireActual<typeof import('@/shared/lib/auth/storage')>('@/shared/lib/auth/storage')

    // getUserContext가 해결되기 전에 다른 전환이 AT를 덮어쓰는 상황 시뮬레이션
    mockGetUserContext.mockImplementation(() => {
      // 비동기 대기 중 다른 전환이 AT를 'newer-token'으로 덮어씀
      realSetAccessToken('newer-token')
      return Promise.resolve(makeUserContextResponse())
    })

    const navigate = jest.fn()

    await applySwitchClientSuccess(
      makeStep99Response(),
      navigate
    )

    // stale guard가 bail out → setAuth·navigate 모두 호출되지 않아야 함
    expect(mockSetAuth).not.toHaveBeenCalled()
    expect(navigate).not.toHaveBeenCalled()
  })

  it('동일 탭 중복 전환 시 두 번째 호출은 무시된다 (in-flight guard)', async () => {
    const { isSwitchClientInProgress: checkInProgress } = jest.requireActual<typeof import('@/shared/lib/auth/switchClientState')>('@/shared/lib/auth/switchClientState')

    let resolveGetUserContext!: (value: unknown) => void
    mockGetUserContext.mockReturnValue(
      new Promise((res) => { resolveGetUserContext = res })
    )

    const navigate = jest.fn()
    const response = makeStep99Response()

    // 첫 호출 시작 (getUserContext 대기 중)
    const p1 = applySwitchClientSuccess(response, navigate)

    // in-flight 상태 확인
    expect(checkInProgress()).toBe(true)

    // 두 번째 호출 — in-flight guard로 즉시 반환
    const p2 = applySwitchClientSuccess(response, navigate)
    await p2

    // 두 번째 호출은 setTokens도 호출하지 않아야 함
    expect(mockSetTokens).toHaveBeenCalledTimes(1)

    // 첫 호출 완료
    resolveGetUserContext(makeUserContextResponse())
    await p1

    // 완료 후 플래그 해제
    expect(checkInProgress()).toBe(false)
  })

  it('전환 중 localStorage에 in-progress 플래그가 설정되고, 완료 시 제거된다', async () => {
    const LS_KEY = 'webadmin-switch-client-in-progress'

    let resolveGetUserContext!: (value: unknown) => void
    mockGetUserContext.mockReturnValue(
      new Promise((res) => { resolveGetUserContext = res })
    )

    const navigate = jest.fn()
    const response = makeStep99Response()

    const p1 = applySwitchClientSuccess(response, navigate)

    // 전환 중 localStorage 플래그 존재
    expect(localStorage.getItem(LS_KEY)).not.toBeNull()

    resolveGetUserContext(makeUserContextResponse())
    await p1

    // 완료 후 localStorage 플래그 제거
    expect(localStorage.getItem(LS_KEY)).toBeNull()
  })

  it('다탭 isSwitchClientInProgress — localStorage 플래그가 최근이면 true', () => {
    const { isSwitchClientInProgress: checkInProgress } = jest.requireActual<typeof import('@/shared/lib/auth/switchClientState')>('@/shared/lib/auth/switchClientState')
    const LS_KEY = 'webadmin-switch-client-in-progress'

    // 플래그 없으면 false
    localStorage.removeItem(LS_KEY)
    expect(checkInProgress()).toBe(false)

    // 최근 타임스탬프 → true (다른 탭이 전환 중)
    localStorage.setItem(LS_KEY, String(Date.now()))
    expect(checkInProgress()).toBe(true)

    // 30초 이상 오래된 타임스탬프 → false (탭 크래시 보호)
    localStorage.setItem(LS_KEY, String(Date.now() - 60_000))
    expect(checkInProgress()).toBe(false)

    localStorage.removeItem(LS_KEY)
  })
})
