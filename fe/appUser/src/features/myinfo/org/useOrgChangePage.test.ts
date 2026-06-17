/**
 * useOrgChangePage 테스트 (#28)
 *
 * 커버 시나리오:
 * 1. 조직 변경 성공 시 queryClient.clear + resetCommonCodes + fetchCommonCodes 호출
 * 2. 호출 순서: clear → resetCommonCodes → fetchCommonCodes
 * 3. 조직 변경 실패 시 캐시 정리 코드 호출되지 않음 (이전 상태 보존)
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 React.useCallback 패스스루 mock 으로 hook 을 직접 호출한다.
 */

import { useOrgChangePage } from './useOrgChangePage'

const mockSwitchClient = jest.fn()
const mockResetCommonCodes = jest.fn()
const mockFetchCommonCodes = jest.fn()
const mockQueryClientClear = jest.fn()
const mockRouterReplace = jest.fn()
const mockApplyAppLoginStepResult = jest.fn()
const mockToastError = jest.fn()
const mockToastSuccess = jest.fn()
const mockShowConfirm = jest.fn()

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useCallback: (fn: () => unknown) => fn,
}))

jest.mock('@repo/api/auth', () => ({
  getSwitchClient: (...args: unknown[]) => mockSwitchClient(...args),
}))

jest.mock('@repo/common-code', () => ({
  resetCommonCodes: () => mockResetCommonCodes(),
  fetchCommonCodes: () => mockFetchCommonCodes(),
}))

jest.mock('@tanstack/react-query', () => ({
  useQueryClient: () => ({ clear: mockQueryClientClear }),
}))

jest.mock('expo-router', () => ({
  useRouter: () => ({ replace: mockRouterReplace }),
}))

jest.mock('@/shared/lib/applyAppLoginStepResult', () => ({
  applyAppLoginStepResult: (...args: unknown[]) => mockApplyAppLoginStepResult(...args),
}))

jest.mock('@/shared/lib/router', () => ({
  toHref: (path: string) => path,
}))

jest.mock('@/shared/stores/toastStore', () => ({
  useToastStore: {
    getState: () => ({ error: mockToastError, success: mockToastSuccess }),
  },
}))

jest.mock('@/shared/config/api', () => ({
  BIZ_ERROR_CODES: { DEVICE_CONFLICT: 31017 },
  // 실제 parseApiError 와 동일하게 error.message 를 우선 사용(없으면 default).
  // 무폴백 정책(2026-06-13)상 소비처는 default 로 '' 를 넘긴다 → 서버 message 없으면 toast 미발생.
  getApiErrorMessage: (e: { message?: string } | null, fallback: string) => e?.message ?? fallback,
  parseApiError: (e: { message?: string } | null, fallback: string) => ({
    code: 0,
    message: e?.message ?? fallback,
  }),
}))

jest.mock('@/shared/stores/alertStore', () => ({
  useAlertStore: {
    getState: () => ({ showConfirm: mockShowConfirm }),
  },
}))

jest.mock('@/shared/config/env', () => ({
  ENV: { APP_PLATFORM: 'app' },
}))

jest.mock('@/core/deviceId', () => ({
  getDeviceIdForApiBody: () => Promise.resolve('test-device-id'),
}))

jest.mock('@/core/storage', () => ({
  authStorage: { setToken: jest.fn(), setRefreshToken: jest.fn() },
}))

jest.mock('./useOrgList', () => ({
  useOrgListForChange: () => ({ data: [], isLoading: false }),
}))

describe('useOrgChangePage — 조직 변경 캐시 정리 (#28)', () => {
  beforeEach(() => {
    mockSwitchClient.mockReset()
    mockResetCommonCodes.mockReset()
    mockFetchCommonCodes.mockReset()
    mockQueryClientClear.mockReset()
    mockApplyAppLoginStepResult.mockReset()
    mockToastError.mockReset()
    mockToastSuccess.mockReset()
    mockShowConfirm.mockReset()
  })

  it('조직 변경 성공 시 queryClient.clear · resetCommonCodes · fetchCommonCodes 를 모두 호출한다', async () => {
    mockSwitchClient.mockResolvedValue({ stepNo: 99 })
    mockApplyAppLoginStepResult.mockResolvedValue(undefined)
    mockFetchCommonCodes.mockResolvedValue(undefined)

    const { handleChangeClick } = useOrgChangePage()
    await handleChangeClick('1')

    expect(mockSwitchClient).toHaveBeenCalledTimes(1)
    expect(mockQueryClientClear).toHaveBeenCalledTimes(1)
    expect(mockResetCommonCodes).toHaveBeenCalledTimes(1)
    expect(mockFetchCommonCodes).toHaveBeenCalledTimes(1)
  })

  it('호출 순서: queryClient.clear → resetCommonCodes → fetchCommonCodes', async () => {
    mockSwitchClient.mockResolvedValue({ stepNo: 99 })
    mockApplyAppLoginStepResult.mockResolvedValue(undefined)

    const order: string[] = []
    mockQueryClientClear.mockImplementation(() => {
      order.push('clear')
    })
    mockResetCommonCodes.mockImplementation(() => {
      order.push('resetCommonCodes')
    })
    mockFetchCommonCodes.mockImplementation(async () => {
      order.push('fetchCommonCodes')
    })

    const { handleChangeClick } = useOrgChangePage()
    await handleChangeClick('1')

    expect(order).toEqual(['clear', 'resetCommonCodes', 'fetchCommonCodes'])
  })

  it('조직 변경 실패 시 캐시 정리 코드를 호출하지 않는다 (이전 상태 보존)', async () => {
    mockSwitchClient.mockRejectedValue(new Error('네트워크 오류'))

    const { handleChangeClick } = useOrgChangePage()
    await handleChangeClick('1')

    expect(mockQueryClientClear).not.toHaveBeenCalled()
    expect(mockResetCommonCodes).not.toHaveBeenCalled()
    expect(mockFetchCommonCodes).not.toHaveBeenCalled()
    // 무폴백: 서버 message(여기선 error.message)를 그대로 toast — FE 폴백 문구 없음
    expect(mockToastError).toHaveBeenCalledWith('네트워크 오류')
  })
})
