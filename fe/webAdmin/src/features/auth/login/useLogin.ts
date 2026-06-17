import { getApiErrorMessage } from '@repo/api'
import {
  getSelectClient,
  isClientSelectStepData,
  isLoginCompleteStepData,
  login,
} from '@repo/api/auth'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import { type LoginRequest, type SelectClientRequest } from '@/entities/auth/types'
import { useAlert } from '@/shared/hooks/useAlert'
import {
  clearAuthForeignKick,
  setAccessToken,
  setAuthRemember,
  setSavedEmail,
} from '@/shared/lib/auth/storage'

import { applySelectClientSuccess, runLoginFollowUpOrRecover } from './applyAuthSession'
import { useAuthMutationRunner } from './useAuthMutationRunner'

/** 로그인 mutation 변수 (API에는 email, password만 전송) */
export type LoginMutationVariables = LoginRequest & { rememberMe?: boolean }

export const useLogin = () => {
  const navigate = useNavigate()
  const { alert } = useAlert()
  const { handleDeviceConflict } = useAuthMutationRunner()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: LoginMutationVariables) => login(data.email, data.password),
    onSuccess: async (response, variables) => {
      /**
       * 레거시 `webadmin-auth-foreign-kick`이 있으면 `getAccessToken`이 null일 수 있음.
       * 로그인 응답 직후 `setAuth`·임시 토큰·`getUserContext` 전에 플래그 해제
       */
      clearAuthForeignKick()
      const rememberMe = variables.rememberMe ?? true

      // 회사 다건 → tempToken + ClientSelectStepData (stepNo는 appUser용, 웹은 미사용)
      if (response.tempToken && isClientSelectStepData(response.stepData)) {
        setAuthRemember(rememberMe)
        setAccessToken(response.tempToken)
        useAuthStore.getState().setPendingClientList(response.stepData.clientList)
        navigate({ to: '/auth/select-client' })
        return
      }

      if (response.accessToken && isLoginCompleteStepData(response.stepData)) {
        await runLoginFollowUpOrRecover(alert.error, () =>
          applySelectClientSuccess(response, navigate, { rememberMe })
        )
        return
      }

      if (response.accessToken) {
        await runLoginFollowUpOrRecover(alert.error, () =>
          applySelectClientSuccess(response, navigate, { rememberMe })
        )
      }
    },
  })
  const { mutateAsync } = mutation

  const handleLogin = useCallback(
    async (data: LoginMutationVariables) => {
      try {
        await mutateAsync(data)
        setSavedEmail(data.rememberMe ? data.email : '')
      } catch (error) {
        if (await handleDeviceConflict(error)) return
        // 31005: NO_CLIENT_ASSIGNED — 소속 회사 없음 (관리자 승인 대기 등)
        const message = getApiErrorMessage(error, '')
        if (message) await alert.error(message)
      }
    },
    [mutateAsync, alert, handleDeviceConflict]
  )

  return { ...mutation, handleLogin }
}

export const useSelectClient = () => {
  const navigate = useNavigate()
  const { alert } = useAlert()
  const { handleDeviceConflict } = useAuthMutationRunner()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: SelectClientRequest) => getSelectClient(data.clientNo),
    onSuccess: async (response) => {
      await runLoginFollowUpOrRecover(alert.error, () =>
        applySelectClientSuccess(response, navigate)
      )
    },
  })
  const { mutateAsync } = mutation

  const handleSelectClient = useCallback(
    async (data: SelectClientRequest) => {
      try {
        await mutateAsync(data)
      } catch (error) {
        if (await handleDeviceConflict(error)) return
        const message = getApiErrorMessage(error, '')
        if (message) await alert.error(message)
        // 상위 오케스트레이션(useSelectClientHandlers 등)이 성공 여부로 후속 처리할 수 있도록 전파
        throw error
      }
    },
    [mutateAsync, alert, handleDeviceConflict]
  )

  return { ...mutation, handleSelectClient }
}
