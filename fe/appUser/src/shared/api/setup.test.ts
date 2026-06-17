/**
 * setup.ts onAuthError 테스트 (#27)
 *
 * 커버 시나리오:
 * 1. setupApi 가 모듈 로드 시 onAuthError 콜백을 등록한다
 * 2. onAuthError 호출 시 authStorage.clearAll + queryClient.clear + authStore.reset 모두 호출
 * 3. 호출 순서: clearAll → clear → reset (#25 useLogout 과 동일 순서)
 */

const mockClearAll = jest.fn()
const mockReset = jest.fn()
const mockQueryClientClear = jest.fn()
const mockSetupApi = jest.fn()

jest.mock('@repo/api', () => ({
  setupApi: (config: unknown) => mockSetupApi(config),
  DEFAULT_PUBLIC_PATHS: [] as string[],
}))

jest.mock('@/core/storage', () => ({
  authStorage: {
    clearAll: () => mockClearAll(),
    getToken: jest.fn(),
    getRefreshToken: jest.fn(),
    setToken: jest.fn(),
    setRefreshToken: jest.fn(),
  },
}))

jest.mock('@/shared/config/env', () => ({
  ENV: { APP_PLATFORM: 'app', API_BASE_URL: 'http://test' },
}))

jest.mock('@/shared/stores/authStore', () => ({
  useAuthStore: { getState: () => ({ reset: mockReset }) },
}))

jest.mock('./queryClient', () => ({
  queryClient: { clear: () => mockQueryClientClear() },
}))

describe('shared/api/setup — onAuthError (#27)', () => {
  beforeAll(() => {
    // mock 들이 정의된 뒤 setup.ts 가 실행되도록 lazy load
    jest.isolateModules(() => {
      jest.requireActual('./setup')
    })
  })

  beforeEach(() => {
    mockClearAll.mockReset()
    mockReset.mockReset()
    mockQueryClientClear.mockReset()
  })

  it('setupApi 가 모듈 로드 시 1회 호출되고 onAuthError 콜백을 전달한다', () => {
    expect(mockSetupApi).toHaveBeenCalledTimes(1)
    const config = mockSetupApi.mock.calls[0][0]
    expect(typeof config.onAuthError).toBe('function')
  })

  it('onAuthError 호출 시 authStorage.clearAll · queryClient.clear · authStore.reset 을 모두 호출한다', async () => {
    const config = mockSetupApi.mock.calls[0][0]
    await config.onAuthError()

    expect(mockClearAll).toHaveBeenCalledTimes(1)
    expect(mockQueryClientClear).toHaveBeenCalledTimes(1)
    expect(mockReset).toHaveBeenCalledTimes(1)
  })

  it('onAuthError 호출 순서: clearAll → queryClient.clear → reset', async () => {
    const order: string[] = []
    mockClearAll.mockImplementation(async () => { order.push('clearAll') })
    mockQueryClientClear.mockImplementation(() => { order.push('queryClient.clear') })
    mockReset.mockImplementation(() => { order.push('reset') })

    const config = mockSetupApi.mock.calls[0][0]
    await config.onAuthError()

    expect(order).toEqual(['clearAll', 'queryClient.clear', 'reset'])
  })
})
