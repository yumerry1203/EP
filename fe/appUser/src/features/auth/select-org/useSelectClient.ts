import { getSelectClient } from '@repo/api/auth'
import { useCallback, useState } from 'react'
import { Alert } from 'react-native'

import { applyWebClientLoginResult } from '@/features/auth/applyWebClientLoginResult'
import { BIZ_ERROR_CODES, parseApiError } from '@/shared/config/api'
import { ENV } from '@/shared/config/env'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'
import { useToastStore } from '@/shared/stores/toastStore'
/**
 * 조직 선택 Hook (로그인 Step 2 완료)
 * - `ENV.APP_PLATFORM === 'app'`: 이후 Step 3~5 가능 — `applyAppLoginStepResult`
 * - `web`: temp/access만 (`useLogin`·`setupApi`와 동일 기준)
 * - 409 DEVICE_CONFLICT: Alert으로 강제 로그인 확인 후 `forceLogin: true` 재시도
 */
export const useSelectClient = () => {
  const [selectingId, setSelectingId] = useState<number | null>(null)

  const handleSelectOrg = useCallback(async (clientNo: number, force = false) => {
    setSelectingId(clientNo)
    try {
      const result = await getSelectClient(clientNo, force ? { forceLogin: true } : undefined)
      if (ENV.APP_PLATFORM === 'app') {
        await applyAppLoginStepResult(result)
      } else {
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
              void handleSelectOrg(clientNo, true)
            },
          },
        ])
        return
      }
      if (message) useToastStore.getState().error(message)
    } finally {
      setSelectingId(null)
    }
  }, [])

  return { selectingId, handleSelectOrg }
}
