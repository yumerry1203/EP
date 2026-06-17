/**
 * useColdStartAutoLogin 테스트
 *
 * 커버 시나리오:
 * 1. 저장된 토큰 없음 → 미인증, loginToken 미호출
 * 2. 토큰 있음 + loginToken 성공 → applyAppLoginStepResult(persistTokens:true), refresh 미호출
 * 3. loginToken 403 → 저장된 RT로 refresh → 새 토큰 저장(setSession) → loginToken 재시도
 * 4. loginToken 403 + 저장 RT 없음 → 미인증 (refresh·apply 미호출)
 * 5. loginToken 403 아닌 에러 → refresh 안 함, 미인증
 *
 * @testing-library/react-native renderHook(React 19 호환 이슈) 대신
 * react의 useEffect 를 패스스루 mock 하여 effect 를 즉시 실행하고 hook 을 직접 호출한다.
 */
import { useColdStartAutoLogin } from './useColdStartAutoLogin'

const mockLoginToken = jest.fn()
const mockRefreshToken = jest.fn()
const mockGetDeviceId = jest.fn()
const mockHydrate = jest.fn()
const mockGetRefreshToken = jest.fn()
const mockSetSession = jest.fn()
const mockApply = jest.fn()
const mockSetAuthenticated = jest.fn()
const mockSetLoading = jest.fn()
const mockGetFcmToken = jest.fn()
const mockUpdateFcmToken = jest.fn()

jest.mock('react', () => ({
  ...jest.requireActual('react'),
  useEffect: (fn: () => void) => {
    fn()
  },
}))

jest.mock('@repo/api/auth', () => ({
  loginToken: (...args: unknown[]) => mockLoginToken(...args),
  refresh: (...args: unknown[]) => mockRefreshToken(...args),
}))

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({ getToken: () => mockGetFcmToken() }),
}))

jest.mock('@repo/api/device', () => ({
  updateFcmToken: (...args: unknown[]) => mockUpdateFcmToken(...args),
}))

jest.mock('@/core/deviceId', () => ({
  getDeviceIdForApiBody: () => mockGetDeviceId(),
}))

jest.mock('@/core/storage', () => ({
  authStorage: {
    hydrateFromSecureStore: () => mockHydrate(),
    getRefreshToken: () => mockGetRefreshToken(),
    setSession: (...args: unknown[]) => mockSetSession(...args),
  },
}))

jest.mock('@/shared/lib/applyAppLoginStepResult', () => ({
  applyAppLoginStepResult: (...args: unknown[]) => mockApply(...args),
}))

jest.mock('@/shared/stores/authStore', () => ({
  useAuthStore: (selector: (s: unknown) => unknown) =>
    selector({ setAuthenticated: mockSetAuthenticated, setLoading: mockSetLoading }),
}))

/** run()의 비동기 체인(여러 await)이 모두 끝나도록 매크로태스크 경계까지 비운다 */
const flush = async () => {
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
  await new Promise<void>((resolve) => setTimeout(resolve, 0))
}

describe('useColdStartAutoLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockGetDeviceId.mockResolvedValue('dev-1')
    mockApply.mockResolvedValue(undefined)
    mockSetSession.mockResolvedValue(undefined)
    mockGetFcmToken.mockResolvedValue('fcm-cold-1')
    mockUpdateFcmToken.mockResolvedValue(undefined)
  })

  it('저장된 토큰 없음 → 미인증, loginToken 미호출', async () => {
    mockHydrate.mockResolvedValue(false)

    useColdStartAutoLogin()
    await flush()

    expect(mockLoginToken).not.toHaveBeenCalled()
    expect(mockSetAuthenticated).toHaveBeenCalledWith(false)
    expect(mockSetLoading).toHaveBeenCalledWith(false)
  })

  it('토큰 있음 + loginToken 성공 → applyAppLoginStepResult(persistTokens:true), refresh 미호출', async () => {
    mockHydrate.mockResolvedValue(true)
    const result = { stepNo: 99 }
    mockLoginToken.mockResolvedValue(result)

    useColdStartAutoLogin()
    await flush()

    expect(mockLoginToken).toHaveBeenCalledWith('dev-1')
    expect(mockApply).toHaveBeenCalledWith(result, { persistTokens: true })
    expect(mockRefreshToken).not.toHaveBeenCalled()
    expect(mockSetLoading).toHaveBeenCalledWith(false)
    // loginToken 은 fcmToken 미전송 → 재인증 성공 후 현재 토큰 1회 동기화
    expect(mockUpdateFcmToken).toHaveBeenCalledWith('fcm-cold-1')
  })

  it('loginToken 403 → 저장 RT로 refresh → 새 토큰 저장 → loginToken 재시도', async () => {
    mockHydrate.mockResolvedValue(true)
    mockGetRefreshToken.mockResolvedValue('rt-1')
    const result = { stepNo: 99 }
    mockLoginToken.mockRejectedValueOnce({ status: 403 }).mockResolvedValueOnce(result)
    mockRefreshToken.mockResolvedValue({ accessToken: 'at-2', refreshToken: 'rt-2' })

    useColdStartAutoLogin()
    await flush()

    expect(mockRefreshToken).toHaveBeenCalledWith('rt-1')
    expect(mockSetSession).toHaveBeenCalledWith('at-2', 'rt-2', true)
    expect(mockLoginToken).toHaveBeenCalledTimes(2)
    expect(mockApply).toHaveBeenCalledWith(result, { persistTokens: true })
  })

  it('loginToken 403 + 저장 RT 없음 → 미인증 (refresh·apply 미호출)', async () => {
    mockHydrate.mockResolvedValue(true)
    mockGetRefreshToken.mockResolvedValue(null)
    mockLoginToken.mockRejectedValue({ status: 403 })

    useColdStartAutoLogin()
    await flush()

    expect(mockRefreshToken).not.toHaveBeenCalled()
    expect(mockApply).not.toHaveBeenCalled()
    expect(mockSetAuthenticated).toHaveBeenCalledWith(false)
    // 재인증 실패 → FCM 동기화도 하지 않음
    expect(mockUpdateFcmToken).not.toHaveBeenCalled()
  })

  it('loginToken 403 아닌 에러 → refresh 안 함, 미인증', async () => {
    mockHydrate.mockResolvedValue(true)
    mockLoginToken.mockRejectedValue({ status: 500 })

    useColdStartAutoLogin()
    await flush()

    expect(mockRefreshToken).not.toHaveBeenCalled()
    expect(mockApply).not.toHaveBeenCalled()
    expect(mockSetAuthenticated).toHaveBeenCalledWith(false)
  })
})
