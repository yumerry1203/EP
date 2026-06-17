import { login as loginApi } from '@repo/api/auth'
import { useCallback, useState } from 'react'
import { Alert } from 'react-native'

import { applyWebClientLoginResult } from '@/features/auth/applyWebClientLoginResult'
import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { ENV } from '@/shared/config/env'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'

import type { LoginFormData } from '../types'
import { buildLoginDeviceInfo } from './buildLoginDeviceInfo'

/**
 * 로그인 플로우 훅
 * - `ENV.APP_PLATFORM === 'app'`: Step(`stepNo`)·`deviceId` — `applyAppLoginStepResult`
 * - `web`: temp/access 분기만 (Step 3~5 UI 없음)
 * - 409 DEVICE_CONFLICT: Alert으로 강제 로그인 확인 후 `forceLogin: true` 재시도
 */
export const useLogin = () => {
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [serverError, setServerError] = useState<string | undefined>()

  const handleLogin = useCallback(async (data: LoginFormData, force = false) => {
    setIsSubmitting(true)
    setServerError(undefined)

    try {
      /** `/app/v1/login` 이면 body에 `deviceInfo`(deviceId 필수) 전송. `APP_PLATFORM`이 실제 URL과 일치해야 함 */
      if (ENV.APP_PLATFORM === 'app') {
        const deviceInfo = await buildLoginDeviceInfo()
        const result = await loginApi(data.email, data.password, {
          deviceInfo,
          ...(force && { forceLogin: true }),
        })
        // 자동로그인 체크 ON → SecureStore 영구 보관 / OFF(또는 미선택) → 메모리만(앱 종료 시 소실)
        await applyAppLoginStepResult(result, { persistTokens: data.autoLogin ?? false })
      } else {
        const result = await loginApi(data.email, data.password)
        await applyWebClientLoginResult(result)
      }
    } catch (error) {
      const { code, message } = parseApiError(error, '')
      if (code === BIZ_ERROR_CODES.DEVICE_CONFLICT) {
        Alert.alert('다른 기기에서 로그인 중', message, [
          { text: '취소', style: 'cancel' },
          {
            text: '강제 로그인',
            style: 'destructive',
            onPress: () => {
              void handleLogin(data, true)
            },
          },
        ])
        return
      }
      setServerError(message)
    } finally {
      setIsSubmitting(false)
    }
  }, [])

  return { handleLogin, isSubmitting, serverError }
}
