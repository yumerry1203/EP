/**
 * useLogout 테스트 (#25)
 *
 * 커버 시나리오:
 * 1. 로그아웃 성공 시 authStorage.clearAll + queryClient.clear + authStore.reset 호출
 * 2. 서버 로그아웃 실패해도 동일하게 모두 호출 (finally 보장)
 * 3. 호출 순서: clearAll → clear → reset
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 React.useCallback 패스스루 mock 으로 hook 을 직접 호출한다.
 */

import { useLogout } from './useLogout'

const mockLogoutApi = jest.fn()
const mockClearAll = jest.fn()
const mockReset = jest.fn()
const mockQueryClientClear = jest.fn()

// React hook 들을 패스스루로 mock — 일반 함수처럼 호출 가능
jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useCallback: (fn: () => unknown) => fn,
}))

jest.mock('@repo/api/auth', () => ({
  logout: () => mockLogoutApi(),
}))

jest.mock('@/core/storage', () => ({
  authStorage: { clearAll: () => mockClearAll() },
}))

jest.mock('@/shared/stores/authStore', () => ({
  useAuthStore: (selector: (s: { reset: () => void }) => unknown) =>
    selector({ reset: mockReset }),
}))

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ clear: mockQueryClientClear }),
}))

describe('useLogout (#25)', () => {
  beforeEach(() => {
    mockLogoutApi.mockReset()
    mockClearAll.mockReset()
    mockReset.mockReset()
    mockQueryClientClear.mockReset()
  })

  it('서버 로그아웃 성공 시 authStorage.clearAll · queryClient.clear · authStore.reset 을 모두 호출한다', async () => {
    mockLogoutApi.mockResolvedValue(undefined)

    const { logout } = useLogout()
    await logout()

    expect(mockLogoutApi).toHaveBeenCalledTimes(1)
    expect(mockClearAll).toHaveBeenCalledTimes(1)
    expect(mockQueryClientClear).toHaveBeenCalledTimes(1)
    expect(mockReset).toHaveBeenCalledTimes(1)
  })

  it('서버 로그아웃 실패해도 authStorage.clearAll · queryClient.clear · authStore.reset 을 호출한다', async () => {
    mockLogoutApi.mockRejectedValue(new Error('서버 오류'))

    const { logout } = useLogout()
    await logout()

    expect(mockClearAll).toHaveBeenCalledTimes(1)
    expect(mockQueryClientClear).toHaveBeenCalledTimes(1)
    expect(mockReset).toHaveBeenCalledTimes(1)
  })

  it('호출 순서: clearAll → queryClient.clear → reset', async () => {
    mockLogoutApi.mockResolvedValue(undefined)

    const order: string[] = []
    mockClearAll.mockImplementation(async () => { order.push('clearAll') })
    mockQueryClientClear.mockImplementation(() => { order.push('queryClient.clear') })
    mockReset.mockImplementation(() => { order.push('reset') })

    const { logout } = useLogout()
    await logout()

    expect(order).toEqual(['clearAll', 'queryClient.clear', 'reset'])
  })

  it('logout 함수를 반환한다', () => {
    mockLogoutApi.mockResolvedValue(undefined)

    const { logout } = useLogout()

    expect(typeof logout).toBe('function')
  })
})
