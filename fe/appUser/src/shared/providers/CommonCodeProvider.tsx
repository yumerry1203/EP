/**
 * 앱 레벨 공통코드 프로바이더 (appUser)
 *
 * - 인증 완료 시점에 공통코드 전체 조회 → @repo/common-code Zustand store 적재
 * - 로그아웃 시 store 초기화 (resetCommonCodes)
 *
 * 사용:
 * <CommonCodeProvider>{children}</CommonCodeProvider>
 *
 * 인증 게이트는 (app)/_layout.tsx 의 isAuthenticated 가드 직후에 마운트되도록 배치
 * → 미인증 상태에서 호출되지 않음 (401/40020 방지)
 *
 * 서버 API: POST /commonCode/getCommonCodeGroupedList (JWT, Redis 12h/24h 캐시)
 */
import { fetchCommonCodes, resetCommonCodes } from '@repo/common-code'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { InteractionManager } from 'react-native'

import { useIsAuthenticated,useIsAuthLoading } from '@/shared/stores/authStore'
interface CommonCodeProviderProps {
  children: ReactNode
}

export const CommonCodeProvider = ({ children }: CommonCodeProviderProps) => {
  const isAuthenticated = useIsAuthenticated()
  const isLoading = useIsAuthLoading()

  useEffect(() => {
    if (isLoading) return
    if (!isAuthenticated) {
      resetCommonCodes()
      return
    }
    
    const task = InteractionManager.runAfterInteractions(() => {
      void fetchCommonCodes()
    })

    return () => task.cancel()
  }, [isAuthenticated, isLoading])

  return <>{children}</>
}

CommonCodeProvider.displayName = 'CommonCodeProvider'
