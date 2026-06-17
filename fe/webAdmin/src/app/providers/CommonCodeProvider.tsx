import { fetchCommonCodes, useCommonCodeStore } from '@repo/common-code'
import type { ReactNode } from 'react'
import { useEffect } from 'react'
import { useShallow } from 'zustand/react/shallow'

import { useAuthStore } from '@/entities/auth/store'
import { isMockAuthEnabled } from '@/shared/lib/auth/mockAuth'
import { mockCommonCodeGroupedList } from '@/shared/mock'
interface CommonCodeProviderProps {
  children: ReactNode
}

/**
 * 앱 레벨 공통코드 프로바이더
 *
 * - 인증 + 조직 선택 완료 시 공통코드 전체 조회 → Zustand store 적재
 * - 조직 전환 시 재조회 (currentClient.clientNo 변경 감지)
 * - 로그아웃 시 store 초기화
 *
 * API: POST /commonCode/getCommonCodeGroupedList (JWT, Redis 12h/24h 캐시)
 */
export const CommonCodeProvider = ({ children }: CommonCodeProviderProps) => {
  const { isAuthenticated, currentClient, authReady } = useAuthStore(
    useShallow((s) => ({
      isAuthenticated: s.isAuthenticated,
      currentClient: s.currentClient,
      authReady: s.authReady,
    }))
  )

  const clientNo = currentClient?.clientNo ?? null
  // authReady: persist hydration 완료 전 조기 fetch 방지 (AuthInit에서 hydration 후 true)
  const isFullyAuthenticated = isAuthenticated && clientNo !== null && authReady

  useEffect(() => {
    if (!isFullyAuthenticated) {
      useCommonCodeStore.getState().reset()
      return
    }
    if (isMockAuthEnabled()) {
      useCommonCodeStore.setState({
        data: mockCommonCodeGroupedList,
        isLoading: false,
        error: null,
      })
      return
    }
    void fetchCommonCodes()
    // isFullyAuthenticated: 로그인/로그아웃/authReady 감지
    // clientNo: 조직 전환 감지 (isFullyAuthenticated가 true인 채로 clientNo만 변경되는 케이스)
  }, [isFullyAuthenticated, clientNo])

  return <>{children}</>
}
CommonCodeProvider.displayName = 'CommonCodeProvider'
