import type { ReactNode } from 'react'
import { useCallback } from 'react'

import { WEBADMIN_GATEWAY_CLIENT_TYPE } from '@/app/config/authProductScope'
import { router } from '@/app/router/router'
import { useAuthStore } from '@/entities/auth/store'
import type { SseForceLogoutThinData } from '@/entities/notification/sseForceLogout'
import { useNotificationListFetch } from '@/entities/notification/useNotificationListFetch'
import { useNotificationSSE } from '@/entities/notification/useNotificationSSE'
import { useAlertStore } from '@/shared/hooks/useAlert'
import { isMockAuthEnabled } from '@/shared/lib/auth/mockAuth'
import { checkAndMarkAuthErrorUi } from '@/shared/lib/auth/errorUiCoalesce'
import { shouldIgnoreWebSingleSessionForceLogout } from '@/shared/lib/auth/singleSessionGrace'
import { isSwitchClientInProgress } from '@/shared/lib/auth/switchClientState'

/**
 * 서버 message 가 null/누락일 때 fallback (forward-compat: 미지 reason 매핑 실패 대비)
 * @see `server-docs/docs-api/event-catalog/force-logout-reason-messages.md` §4 Forward-Compat
 */
const DEFAULT_FORCE_LOGOUT_MESSAGE = '세션이 종료되었습니다. 다시 로그인해주세요.'

/** @see `server-docs/docs-api/event-catalog/force-logout-reason-messages.md` 시나리오 4 */
const WEB_SINGLE_SESSION_REASON = 'WEB_SINGLE_SESSION' as const

interface NotificationInitProps {
  children: ReactNode
}

const NotificationSession = ({ children }: NotificationInitProps) => {
  const authReady = useAuthStore((s) => s.authReady)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const currentClient = useAuthStore((s) => s.currentClient)
  const accessToken = useAuthStore((s) => s.accessToken)
  const clearAuth = useAuthStore((s) => s.clearAuth)

  const sessionReady =
    authReady && isAuthenticated && currentClient != null && Boolean(accessToken)

  const getForceLogoutContext = useCallback(
    () => ({
      appPlatform: WEBADMIN_GATEWAY_CLIENT_TYPE,
      currentClientNo: useAuthStore.getState().currentClient?.clientNo ?? null,
    }),
    []
  )

  const onForceLogout = useCallback(
    async (data: SseForceLogoutThinData) => {
      if (data.reason === 'CLIENT_SWITCH') {
        return
      }

      if (
        data.reason === WEB_SINGLE_SESSION_REASON &&
        (isSwitchClientInProgress() || shouldIgnoreWebSingleSessionForceLogout())
      ) {
        return
      }

      if (!useAuthStore.getState().isAuthenticated) {
        return
      }

      clearAuth()

      const currentPath = router.state.location.pathname
      if (currentPath !== '/') {
        await router.navigate({ to: '/' })
      }
      if (!checkAndMarkAuthErrorUi()) {
        const message = data.message ?? DEFAULT_FORCE_LOGOUT_MESSAGE
        void useAlertStore.getState().showAlert(message)
      }
    },
    [clearAuth]
  )

  useNotificationListFetch(sessionReady)
  useNotificationSSE({
    enabled: sessionReady && !isMockAuthEnabled(),
    accessToken,
    getForceLogoutContext,
    onForceLogout,
  })

  return <>{children}</>
}
NotificationSession.displayName = 'NotificationSession'

export const NotificationInit = ({ children }: NotificationInitProps) => {
  return <NotificationSession>{children}</NotificationSession>
}
NotificationInit.displayName = 'NotificationInit'
