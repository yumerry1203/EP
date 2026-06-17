/**
 * authStorage.authEpoch — 세션 세대 번호 bump 불변식
 *
 * `@repo/api`가 요청/응답 epoch 를 비교해 회사 전환 시 늦은 응답을 폐기(SESSION_SUPERSEDED)하므로,
 * epoch 는 **세션 식별이 바뀔 때만** 올라가야 한다:
 *   - setSession(로그인·회사전환)·clearAll(로그아웃) → +1
 *   - setToken/setRefreshToken(refresh 토큰 회전 = 같은 세션) → 유지 (올리면 정상 응답이 잘못 폐기됨)
 */
import { authStorage } from './storage'

jest.mock('expo-secure-store', () => ({
  getItemAsync: jest.fn(async () => null),
  setItemAsync: jest.fn(async () => undefined),
  deleteItemAsync: jest.fn(async () => undefined),
  AFTER_FIRST_UNLOCK_THIS_DEVICE_ONLY: 'afu-this-device-only',
}))
jest.mock('@react-native-async-storage/async-storage', () => ({
  getItem: jest.fn(async () => null),
  setItem: jest.fn(async () => undefined),
  removeItem: jest.fn(async () => undefined),
  clear: jest.fn(async () => undefined),
}))
jest.mock('expo-constants', () => ({ appOwnership: null }))

describe('authStorage authEpoch bump 불변식', () => {
  it('setSession·clearAll 만 +1, refresh 토큰 회전(setToken/setRefreshToken)은 유지', async () => {
    const base = authStorage.getAuthEpoch()

    await authStorage.setSession('at', 'rt', false)
    expect(authStorage.getAuthEpoch()).toBe(base + 1)

    // refresh 토큰 회전 — 같은 세션이므로 epoch 불변
    await authStorage.setToken('at2')
    await authStorage.setRefreshToken('rt2')
    expect(authStorage.getAuthEpoch()).toBe(base + 1)

    await authStorage.clearAll()
    expect(authStorage.getAuthEpoch()).toBe(base + 2)
  })

  it('setTempSession(전이 토큰)은 epoch 를 올리지 않는다 (다단계 로그인 중 step 요청 폐기 방지)', async () => {
    const base = authStorage.getAuthEpoch()
    await authStorage.setTempSession('temp', false)
    expect(authStorage.getAuthEpoch()).toBe(base)
  })
})
