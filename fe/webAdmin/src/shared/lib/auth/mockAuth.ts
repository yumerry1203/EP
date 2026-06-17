import { useCommonCodeStore } from '@repo/common-code'

import { env } from '@/shared/config/env'
import { useSystemErrorStore } from '@/shared/stores/systemErrorStore'
import { mockCommonCodeGroupedList, mockUserContextResponse } from '@/shared/mock'

import {
  AUTH_ACCESS_TOKEN_KEY,
  AUTH_STORAGE_KEY,
  setAccessToken,
} from './storage'

/** VITE_MOCK_AUTH=true — 백엔드·로그인 없이 관리자 화면 로컬 개발용 */
export const isMockAuthEnabled = (): boolean => env.VITE_MOCK_AUTH

export const MOCK_ACCESS_TOKEN = 'mock-access-token-dev'
export const MOCK_REFRESH_TOKEN = 'mock-refresh-token-dev'

export { mockUserContextResponse }

/** guards.getAuthStateSync() mock 반환값 */
export const getMockAuthStateSync = (): {
  isAuthenticated: boolean
  currentClient: { clientNo: number; clientName: string }
  userRole: string
  reagreeRequired: boolean
} => ({
  isAuthenticated: true,
  currentClient: {
    clientNo: mockUserContextResponse.currentClient.clientNo,
    clientName: mockUserContextResponse.currentClient.clientName,
  },
  userRole: mockUserContextResponse.currentUser.userRole,
  reagreeRequired: false,
})

/**
 * 앱 시작 직전 localStorage에 mock 인증 스냅샷 주입.
 * Zustand persist(`auth-storage`)·AT(`auth-access-token`) 형식은 store partialize와 동일.
 */
export const bootstrapMockAuthIfEnabled = (): void => {
  if (!isMockAuthEnabled() || typeof window === 'undefined') return

  useSystemErrorStore.getState().hide()

  setAccessToken(MOCK_ACCESS_TOKEN)

  const currentClient = {
    clientNo: mockUserContextResponse.currentClient.clientNo,
    clientName: mockUserContextResponse.currentClient.clientName,
  }

  localStorage.setItem(
    AUTH_STORAGE_KEY,
    JSON.stringify({
      state: {
        user: mockUserContextResponse.currentUser,
        refreshToken: MOCK_REFRESH_TOKEN,
        isAuthenticated: true,
        currentClient,
        rememberMe: true,
        pendingReagreeTermsList: null,
      },
      version: 0,
    })
  )

  useCommonCodeStore.setState({
    data: mockCommonCodeGroupedList,
    isLoading: false,
    error: null,
  })

  if (localStorage.getItem(AUTH_ACCESS_TOKEN_KEY) !== MOCK_ACCESS_TOKEN) {
    setAccessToken(MOCK_ACCESS_TOKEN)
  }
}
