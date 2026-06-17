/**
 * useLogin 훅 테스트
 *
 * 커버 시나리오:
 * 1. APP_PLATFORM='app' → loginApi 에 deviceInfo.deviceId 전달, applyAppLoginStepResult 호출
 * 2. APP_PLATFORM='web' → loginApi 에 deviceInfo 미전달, applyWebClientLoginResult 호출
 * 3. DEVICE_CONFLICT → Alert.alert 호출, 강제 로그인 버튼 onPress 시 forceLogin=true 재시도
 * 4. 일반 에러 → handleLogin 흐름 통과 (serverError 는 state 라 직접 검증 불가)
 * 5. 성공 플로우는 throw 없이 종료
 *
 * @testing-library/react-native v13 + React 19 의 react-test-renderer 호환 이슈가 있어
 * renderHook 대신 React.useCallback/useState 를 패스스루 mock 으로 hook 을 직접 호출한다.
 * useState 는 (initial, setter) 를 반환하는 패스스루 — state 변화 검증은 mock 호출 검증으로 대체한다.
 */

// React hook 들을 패스스루로 mock
import { login as loginApi } from '@repo/api/auth'
import { Alert } from 'react-native'

import { applyWebClientLoginResult } from '@/features/auth/applyWebClientLoginResult'
import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'

import type { LoginFormData } from '../types'
import { buildLoginDeviceInfo } from './buildLoginDeviceInfo'
import { useLogin } from './useLogin'

jest.mock('react', () => {
  const actual = jest.requireActual('react')
  return {
    ...actual,
    useState: (mockInitial: unknown) => [
      typeof mockInitial === 'function' ? (mockInitial as () => unknown)() : mockInitial,
      jest.fn(),
    ],
    useCallback: (mockFn: (...mockArgs: unknown[]) => unknown) => mockFn,
  }
})

// react-native Alert 만 mock (PlatformConstants TurboModule 의존 회피).
// import 보다 먼저 정의되어야 하므로 jest.mock 으로 처리.
jest.mock('react-native', () => ({
  Alert: { alert: jest.fn() },
}))

// ---- 모킹 ----
jest.mock('@/shared/config/api', () => ({
  BIZ_ERROR_CODES: { DEVICE_CONFLICT: 31017 },
  parseApiError: jest.fn(),
}))

jest.mock('@/shared/config/env', () => ({
  ENV: { APP_PLATFORM: 'app' as 'app' | 'web' },
}))

jest.mock('@repo/api/auth', () => ({
  login: jest.fn(),
}))

jest.mock('./buildLoginDeviceInfo', () => ({
  buildLoginDeviceInfo: jest.fn(async () => ({ deviceId: 'device-xyz', platformCode: 'AOS' })),
}))

jest.mock('@/features/auth/applyWebClientLoginResult', () => ({
  applyWebClientLoginResult: jest.fn(async () => {}),
}))

jest.mock('@/shared/lib/applyAppLoginStepResult', () => ({
  applyAppLoginStepResult: jest.fn(async () => {}),
}))

const envMock = jest.requireMock('@/shared/config/env') as { ENV: { APP_PLATFORM: 'app' | 'web' } }

const FORM: LoginFormData = {
  email: 'user@test.com',
  password: 'Pa$$w0rd!',
  autoLogin: false,
}

const mocked = (fn: unknown) => fn as jest.Mock

describe('useLogin', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    envMock.ENV.APP_PLATFORM = 'app'
    mocked(parseApiError).mockReturnValue({ code: 99999, message: '로그인에 실패했습니다.' })
  })

  it("APP_PLATFORM='app' 에서는 deviceInfo.deviceId 포함 loginApi 호출 후 applyAppLoginStepResult 실행", async () => {
    envMock.ENV.APP_PLATFORM = 'app'
    const stepResult = { stepNo: 99 }
    mocked(loginApi).mockResolvedValue(stepResult)

    const { handleLogin } = useLogin()

    await handleLogin(FORM)

    expect(buildLoginDeviceInfo).toHaveBeenCalledTimes(1)
    expect(loginApi).toHaveBeenCalledWith(FORM.email, FORM.password, {
      deviceInfo: { deviceId: 'device-xyz', platformCode: 'AOS' },
    })
    // 자동로그인 OFF(FORM.autoLogin=false) → persistTokens: false (메모리만)
    expect(applyAppLoginStepResult).toHaveBeenCalledWith(stepResult, { persistTokens: false })
    expect(applyWebClientLoginResult).not.toHaveBeenCalled()
  })

  it("APP_PLATFORM='app' 자동로그인 ON → applyAppLoginStepResult persistTokens: true", async () => {
    envMock.ENV.APP_PLATFORM = 'app'
    const stepResult = { stepNo: 99 }
    mocked(loginApi).mockResolvedValue(stepResult)

    const { handleLogin } = useLogin()

    await handleLogin({ ...FORM, autoLogin: true })

    expect(applyAppLoginStepResult).toHaveBeenCalledWith(stepResult, { persistTokens: true })
  })

  it("APP_PLATFORM='web' 에서는 deviceId 없이 loginApi 호출 후 applyWebClientLoginResult 실행", async () => {
    envMock.ENV.APP_PLATFORM = 'web'
    const webResult = { accessToken: 'tkn' }
    mocked(loginApi).mockResolvedValue(webResult)

    const { handleLogin } = useLogin()

    await handleLogin(FORM)

    expect(buildLoginDeviceInfo).not.toHaveBeenCalled()
    expect(loginApi).toHaveBeenCalledWith(FORM.email, FORM.password)
    expect(applyWebClientLoginResult).toHaveBeenCalledWith(webResult)
    expect(applyAppLoginStepResult).not.toHaveBeenCalled()
  })

  it('일반 에러 발생 시 Alert 는 호출되지 않고 parseApiError 가 호출된다', async () => {
    envMock.ENV.APP_PLATFORM = 'app'
    const err = new Error('boom')
    mocked(loginApi).mockRejectedValue(err)
    mocked(parseApiError).mockReturnValue({
      code: 40000,
      message: '아이디 또는 비밀번호를 확인해주세요.',
    })
    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {})

    const { handleLogin } = useLogin()

    await handleLogin(FORM)

    // 무폴백 정책(2026-06-13): 폴백 문구 없이 빈 문자열 default — 서버 message 그대로 노출
    expect(parseApiError).toHaveBeenCalledWith(err, '')
    expect(alertSpy).not.toHaveBeenCalled()
  })

  it('DEVICE_CONFLICT 시 Alert 표시 및 강제 로그인 onPress 에서 forceLogin=true 로 재시도', async () => {
    envMock.ENV.APP_PLATFORM = 'app'
    mocked(parseApiError).mockReturnValue({
      code: BIZ_ERROR_CODES.DEVICE_CONFLICT,
      message: '다른 기기에서 로그인 중입니다.',
    })
    // 첫 호출: reject → Alert / 두번째 호출(force): resolve
    mocked(loginApi)
      .mockRejectedValueOnce(new Error('conflict'))
      .mockResolvedValueOnce({ stepNo: 99 })

    const alertSpy = jest.spyOn(Alert, 'alert').mockImplementation(() => {})

    const { handleLogin } = useLogin()

    await handleLogin(FORM)

    expect(alertSpy).toHaveBeenCalledTimes(1)
    const [, , buttons] = alertSpy.mock.calls[0]
    expect(buttons).toBeDefined()
    const forceBtn = buttons!.find((b) => b.text === '강제 로그인')
    expect(forceBtn).toBeDefined()

    // 강제 로그인 onPress → forceLogin: true 로 재호출
    forceBtn!.onPress?.()
    await new Promise((resolve) => setTimeout(resolve, 0))

    expect(loginApi).toHaveBeenCalledTimes(2)
    expect(loginApi).toHaveBeenNthCalledWith(2, FORM.email, FORM.password, {
      deviceInfo: { deviceId: 'device-xyz', platformCode: 'AOS' },
      forceLogin: true,
    })
    expect(applyAppLoginStepResult).toHaveBeenCalledTimes(1)
  })

  it('성공 플로우는 throw 없이 종료된다', async () => {
    envMock.ENV.APP_PLATFORM = 'app'
    mocked(loginApi).mockResolvedValue({ stepNo: 99 })

    const { handleLogin } = useLogin()

    await expect(handleLogin(FORM)).resolves.toBeUndefined()
  })
})
