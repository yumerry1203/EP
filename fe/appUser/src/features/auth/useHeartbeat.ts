import { heartbeat } from '@repo/api/auth'
import { useEffect, useRef } from 'react'
import { AppState, type AppStateStatus } from 'react-native'

import { useIsAuthenticated } from '@/shared/stores/authStore'
/**
 * 앱 포그라운드 진입 시 heartbeat 호출 (app-only, api-docs §10.12)
 *
 * - AppState 'background'/'inactive' → 'active' 전환 시에만 호출 (초기 마운트 제외)
 * - 미인증 상태에서는 호출하지 않음
 * - heartbeat 실패는 무시 (백그라운드 복귀 시 토큰 만료 상태일 수 있으나, 인터셉터가 처리)
 * - web(webAdmin) clientType이면 서버가 CLIENT_TYPE_INVALID(13002)로 거부 → 무시
 */
export const useHeartbeat = () => {
  const isAuthenticated = useIsAuthenticated()
  const appStateRef = useRef<AppStateStatus>(AppState.currentState)

  useEffect(() => {
    if (!isAuthenticated) return

    const subscription = AppState.addEventListener('change', (nextState) => {
      if (appStateRef.current !== 'active' && nextState === 'active') {
        void heartbeat().catch(() => {
          // 실패 무시: 백그라운드 복귀 시 AT 만료 가능 → 다음 API 호출 시 인터셉터가 refresh 처리
        })
      }
      appStateRef.current = nextState
    })

    return () => subscription.remove()
  }, [isAuthenticated])
}
