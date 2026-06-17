/**
 * useFcmToken 훅 테스트
 *
 * 커버 시나리오:
 * 1. 비인증 → onTokenRefresh 구독 안 함 (early return)
 * 2. 인증 → onTokenRefresh 구독 (즉시 sync 는 하지 않음 — 신규 로그인 중복 호출 제거)
 * 3. 토큰 회전 콜백이 updateFcmToken(token) 호출
 * 4. updateFcmToken 실패 → silent (콜백이 throw 하지 않음)
 * 5. cleanup → 구독 해제(unsubscribe) 호출
 *
 * useLogin.test.ts 와 동일하게 renderHook 대신 React.useEffect 를 패스스루 mock 으로
 * 즉시 실행하고, cleanup 은 mock 홀더에 캡처해 검증한다.
 */

import { updateFcmToken } from '@repo/api/device'

import { useFcmToken } from './useFcmToken'

// ── React useEffect 패스스루 — effect 즉시 실행 + cleanup 캡처 ──────────────────
const mockEffectHolder: { cleanup: (() => void) | void } = { cleanup: undefined }

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useEffect: (fn: () => (() => void) | void) => {
      mockEffectHolder.cleanup = fn()
    },
  }
})

// ── @react-native-firebase/messaging mock ─────────────────────────────────────
const mockOnTokenRefresh = jest.fn()
const mockUnsubscribe = jest.fn()

jest.mock('@react-native-firebase/messaging', () => ({
  __esModule: true,
  default: () => ({ onTokenRefresh: mockOnTokenRefresh }),
}))

// ── @repo/api/device mock ─────────────────────────────────────────────────────
jest.mock('@repo/api/device', () => ({
  updateFcmToken: jest.fn(),
}))

// ── authStore mock — 인증 상태 제어 ───────────────────────────────────────────
const mockIsAuthenticated = { value: true }

jest.mock('@/shared/stores/authStore', () => ({
  useIsAuthenticated: () => mockIsAuthenticated.value,
}))

const updateFcmTokenMock = updateFcmToken as jest.MockedFunction<typeof updateFcmToken>

/** onTokenRefresh 에 전달된 콜백 추출 */
const getRefreshCallback = (): ((token: string) => void) =>
  mockOnTokenRefresh.mock.calls[0][0] as (token: string) => void

describe('useFcmToken', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    mockEffectHolder.cleanup = undefined
    mockIsAuthenticated.value = true
    mockOnTokenRefresh.mockReturnValue(mockUnsubscribe)
    updateFcmTokenMock.mockResolvedValue(undefined)
  })

  it('비인증 상태에서는 onTokenRefresh 를 구독하지 않는다', () => {
    mockIsAuthenticated.value = false

    useFcmToken()

    expect(mockOnTokenRefresh).not.toHaveBeenCalled()
    expect(mockEffectHolder.cleanup).toBeUndefined()
  })

  it('인증 상태에서 onTokenRefresh 를 구독한다 (즉시 sync 는 하지 않는다)', () => {
    useFcmToken()

    expect(mockOnTokenRefresh).toHaveBeenCalledTimes(1)
    expect(typeof getRefreshCallback()).toBe('function')
    // 즉시 sync 제거 — 마운트만으로 updateFcmToken 을 호출하지 않음
    expect(updateFcmTokenMock).not.toHaveBeenCalled()
  })

  it('토큰 회전 시 updateFcmToken 을 회전 토큰으로 호출한다', () => {
    useFcmToken()

    getRefreshCallback()('new-fcm-token')

    expect(updateFcmTokenMock).toHaveBeenCalledWith('new-fcm-token')
  })

  it('updateFcmToken 실패는 silent — 콜백이 throw 하지 않는다', async () => {
    updateFcmTokenMock.mockRejectedValue(new Error('92002 ACCESS_DENIED'))

    useFcmToken()

    const callback = getRefreshCallback()
    expect(() => callback('rotated-token')).not.toThrow()
    // 거부된 프로미스가 .catch 로 흡수되는지 — microtask flush 후에도 에러 전파 없음
    await Promise.resolve()
    expect(updateFcmTokenMock).toHaveBeenCalledWith('rotated-token')
  })

  it('cleanup 시 구독을 해제한다', () => {
    useFcmToken()

    expect(mockEffectHolder.cleanup).toEqual(expect.any(Function))
    ;(mockEffectHolder.cleanup as () => void)()

    expect(mockUnsubscribe).toHaveBeenCalledTimes(1)
  })
})
