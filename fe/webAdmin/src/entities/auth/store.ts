import type { LoginClientItem, UserContextResponse, UserContextUser } from '@repo/api/auth'
import type { TermsReagreeItem } from '@repo/api/terms'
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

import {
  AUTH_STORAGE_KEY,
  authPersistWebStorage,
  clearAllAuthStorage,
  clearAuthForeignKick,
  setAccessToken,
  setAuthRemember,
  withPersistWriteSuppressed,
} from '@/shared/lib/auth/storage'

import { type AuthState, type CurrentClient } from './types'

interface AuthStore extends AuthState {
  /**
   * 인증 세션 세대(메모리만, persist 제외). 로그아웃·재로그인 시 증가.
   * `@repo/api` 응답 인터셉터가 요청 시점과 비교해 늦게 도착한 응답을 폐기할 때 사용.
   */
  authEpoch: number
  /** 토큰 준비 완료 (로그인 직후 또는 refresh 완료). WebSocket·알림 초기 로드 트리거용 */
  authReady: boolean
  /**
   * AT — `auth-access-token` localStorage와 동기 (persist 제외). UI 구독용 복제본.
   * 원본 읽기는 `getAccessToken()` (디스크 우선).
   */
  accessToken: string | null
  /**
   * 로그인·조직선택 응답의 `reagreeTermsList` (termsReagreeRequired=true일 때).
   * 재동의 화면: getTermsDetail로 전문 조회 → insertAgreeTerms.
   */
  pendingReagreeTermsList: TermsReagreeItem[] | null
  setPendingReagreeTerms: (list: TermsReagreeItem[] | null) => void
  /**
   * CLIENT_SELECT 로그인 시 서버가 내려주는 회사 선택 목록 (tempToken 유효 동안만 유지)
   * /auth/select-client 화면에서 소비 후 null로 초기화
   */
  pendingClientList: LoginClientItem[] | null
  setPendingClientList: (list: LoginClientItem[] | null) => void
  setAuth: (
    user: UserContextUser,
    accessToken: string,
    refreshToken: string,
    currentClient?: CurrentClient | null,
    rememberMe?: boolean
  ) => void
  /** 리프레시 응답 시 Access/Refresh만 갱신 (메모리 + persist) */
  setTokens: (accessToken: string, refreshToken: string) => void
  clearAuth: () => void
  updateUser: (user: Partial<UserContextUser>) => void
  /** POST /session/getUserContext 응답으로 user·currentClient만 동기화 (토큰은 유지) */
  syncFromMe: (ctx: UserContextResponse) => void
}

const authPersistStorage = createJSONStorage(() => authPersistWebStorage)

/**
 * 인증 스토어 (Zustand)
 * FSD 원칙: entities는 상태만 관리, 액션은 features에서 처리
 *
 * 토큰 저장 전략:
 * - Access Token: localStorage `auth-access-token` + setAccessToken, persist 제외
 * - Refresh/상태: persist → localStorage (`authPersistWebStorage`)
 */
export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      user: null,
      refreshToken: null,
      isAuthenticated: false,
      currentClient: null,
      rememberMe: true,
      authEpoch: 0,
      authReady: false,
      accessToken: null,
      pendingReagreeTermsList: null,
      pendingClientList: null,

      setPendingReagreeTerms: (list) => set({ pendingReagreeTermsList: list }),
      setPendingClientList: (list) => set({ pendingClientList: list }),

      setAuth: (user, accessToken, refreshToken, currentClient = null, rememberMe) => {
        clearAuthForeignKick()
        const nextRemember = rememberMe ?? get().rememberMe ?? true
        setAuthRemember(nextRemember)
        setAccessToken(accessToken)
        set((s) => ({
          user,
          refreshToken,
          isAuthenticated: true,
          currentClient: currentClient ?? null,
          rememberMe: nextRemember,
          authEpoch: s.authEpoch + 1,
          authReady: true,
          accessToken,
        }))
      },

      setTokens: (accessToken, refreshToken) => {
        setAccessToken(accessToken)
        set({ refreshToken, authReady: true, accessToken })
      },

      clearAuth: () => {
        withPersistWriteSuppressed(() => {
          clearAllAuthStorage() // 내부에서 setAccessToken(null) → _memoryAT 초기화
          set((s) => ({
            user: null,
            refreshToken: null,
            isAuthenticated: false,
            currentClient: null,
            rememberMe: true,
            authEpoch: s.authEpoch + 1,
            authReady: true, // 인증 상태 확정(미인증). CommonCodeProvider 등 authReady 구독 컴포넌트가 즉시 reset 처리하도록
            accessToken: null,
            pendingReagreeTermsList: null,
            pendingClientList: null,
          }))
        })
      },

      updateUser: (userData) => {
        set((state) => ({
          user: state.user ? { ...state.user, ...userData } : null,
        }))
      },

      syncFromMe: (ctx) => {
        const currentClient: CurrentClient | null = ctx.currentClient
          ? {
              clientNo: ctx.currentClient.clientNo,
              clientName: ctx.currentClient.clientName,
            }
          : null
        set({ user: ctx.currentUser, currentClient })
      },
    }),
    {
      name: AUTH_STORAGE_KEY,
      storage: authPersistStorage,
      // 명시적 직렬화 대상만 persist — 향후 상태 필드 추가 시 의도치 않은 persist 방지
      partialize: (state) => ({
        user: state.user,
        refreshToken: state.refreshToken,
        isAuthenticated: state.isAuthenticated,
        currentClient: state.currentClient,
        rememberMe: state.rememberMe,
        pendingReagreeTermsList: state.pendingReagreeTermsList,
      }),
    }
  )
)
