/**
 * 다탭 `storage` 동기 — 회사 전환·**다른 계정 로그인** 포함, 기획 `force-logout-scenarios` 3번(다중 탭 컨텍스트 동기화)과 동일하게
 * 공용 localStorage가 갱신되면 모든 탭이 동일 세션(AT·persist)으로 맞춘다.
 * 제품 범위: 브라우저 `web`만 — @/app/config/authProductScope
 */
import type { UserContextUser } from '@repo/api/auth'
import type { TermsReagreeItem } from '@repo/api/terms'
import type { ReactNode } from 'react'
import { useEffect } from 'react'

import { router } from '@/app/router/router'
import { useAuthStore } from '@/entities/auth/store'
import { type CurrentClient, mapServerUserRoleToUserRole } from '@/entities/auth/types'
import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'
import { useMaskingSessionStore } from '@/entities/masking/store'
import { navigateToSessionAfterCrossTabSync } from '@/features/auth/authSessionNavigation'
import { queryClient } from '@/shared/config/query-client'
import { useAlertStore } from '@/shared/hooks/useAlert'
import { checkAndMarkAuthErrorUi } from '@/shared/lib/auth/errorUiCoalesce'
import { armWebSingleSessionGracePeriod } from '@/shared/lib/auth/singleSessionGrace'
import {
  AUTH_ACCESS_TOKEN_KEY,
  AUTH_STORAGE_KEY,
  isAuthForeignKickedInThisTab,
  parseAuthPersistSliceFromRaw,
  setAccessToken,
  withPersistWriteSuppressed,
} from '@/shared/lib/auth/storage'

interface AuthInitProps {
  children: ReactNode
}

/** 타 탭에서 persist 키 제거(로그아웃) 시: 공용 키 정리 → 즉시 리다이렉트 → 확인용 alert */
const runCrossTabStorageRemovedLogout = async (message: string) => {
  // router.state.location.pathname 사용 — window.location.pathname은 navigate 전환 중 불일치 가능 (NotificationInit 동일 패턴)
  const path = router.state.location.pathname
  useAuthStore.getState().clearAuth()
  if (path === '/') return
  await router.navigate({ to: '/' })
  if (!checkAndMarkAuthErrorUi()) {
    void useAlertStore.getState().showAlert(message)
  }
}

/** persist·다탭 `auth-storage`·`auth-access-token` 동기화 — 스냅샷 병합 후 로그인과 동일한 목적지로 정렬 */
export const AuthInit = ({ children }: AuthInitProps) => {
  useEffect(() => {
    const syncAccessTokenFromDisk = () => {
      if (typeof window === 'undefined' || isAuthForeignKickedInThisTab()) return
      if (!useAuthStore.getState().isAuthenticated) return
      const at = localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)
      if (at == null || at.length === 0) return
      setAccessToken(at)
      useAuthStore.setState({ accessToken: at })
    }

    const handleHydration = () => {
      syncAccessTokenFromDisk()
      useAuthStore.setState({ authReady: true })
    }

    if (useAuthStore.persist.hasHydrated()) {
      handleHydration()
      return
    }

    const unsub = useAuthStore.persist.onFinishHydration(handleHydration)
    return () => unsub()
  }, [])

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key !== AUTH_STORAGE_KEY || e.storageArea !== localStorage) return

      if (e.newValue == null) {
        /** persist가 setItem(미인증 JSON) → 다른 탭이 다시 `clearAuth` → 무한 ping-pong 방지 */
        if (!useAuthStore.getState().isAuthenticated) {
          return
        }
        void runCrossTabStorageRemovedLogout('로그아웃되었습니다.')
        return
      }

      const slice = parseAuthPersistSliceFromRaw(e.newValue)
      if (!slice) return

      if (!slice.isAuthenticated) {
        if (!useAuthStore.getState().isAuthenticated) {
          return
        }
        useAuthStore.getState().clearAuth()
        return
      }

      const prev = useAuthStore.getState()
      const nextUser = slice.user as UserContextUser | null
      const nextClient = slice.currentClient as CurrentClient | null
      const prevClientNo = prev.currentClient?.clientNo ?? null
      const nextClientNo = nextClient?.clientNo ?? null

      /** 다른 탭에서 다른 계정으로 로그인 */
      const isOtherTabUserChange =
        prev.isAuthenticated &&
        slice.isAuthenticated &&
        prev.user != null &&
        nextUser != null &&
        prev.user.userNo !== nextUser.userNo

      /** 같은 계정·다른 접속 회사 */
      const isOtherTabCompanyChange =
        prev.isAuthenticated && slice.isAuthenticated && prevClientNo !== nextClientNo

      /** 로그인 화면 등 — 다른 탭 로그인으로 공용 persist가 인증됨 */
      const becameAuthenticatedViaOtherTab = !prev.isAuthenticated && slice.isAuthenticated

      const nextTermsList = slice.pendingReagreeTermsList as TermsReagreeItem[] | null
      const prevTermsPending = (prev.pendingReagreeTermsList?.length ?? 0) > 0
      const nextTermsPending = (nextTermsList?.length ?? 0) > 0

      const routeResyncFromMerge =
        nextUser != null &&
        (mapServerUserRoleToUserRole(prev.user?.userRole) !== mapServerUserRoleToUserRole(nextUser.userRole) ||
          prevClientNo !== nextClientNo ||
          prevTermsPending !== nextTermsPending)

      const needsSessionNavigation =
        becameAuthenticatedViaOtherTab ||
        isOtherTabUserChange ||
        isOtherTabCompanyChange ||
        routeResyncFromMerge

      const atFromDisk = localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)
      if (atFromDisk != null && atFromDisk.length > 0) {
        setAccessToken(atFromDisk)
      }

      /**
       * withPersistWriteSuppressed: StorageEvent를 수신한 탭에서 setState → Zustand persist가
       * auth-storage를 다시 setItem → 원본 탭이 또 StorageEvent 수신 → 무한 ping-pong 방지.
       * localStorage에는 이미 올바른 값이 있으므로(다른 탭이 기록) persist 재기록은 불필요.
       */
      withPersistWriteSuppressed(() => {
        useAuthStore.setState((s) => ({
          user: nextUser,
          refreshToken: slice.refreshToken,
          isAuthenticated: true,
          currentClient: nextClient,
          rememberMe: slice.rememberMe,
          pendingReagreeTermsList: nextTermsList,
          pendingClientList:
            becameAuthenticatedViaOtherTab || isOtherTabUserChange ? null : s.pendingClientList,
          authEpoch: s.authEpoch + 1,
          accessToken:
            atFromDisk != null && atFromDisk.length > 0 ? atFromDisk : s.accessToken,
        }))
      })

      /**
       * 다른 탭 persist 병합 직후: 로컬 React Query에 남은 getUserContext 캐시가
       * `useGetMe`의 syncFromMe로 구 접속 회사를 다시 덮어쓰는 것을 막는다.
       * (gcTime>0 일 때 이전 meQueryKey 스냅샷이 남는 경우와 동일한 증상.)
       */
      queryClient.removeQueries({ queryKey: ME_QUERY_KEY })

      if (isOtherTabCompanyChange) {
        armWebSingleSessionGracePeriod()
        useMaskingSessionStore.getState().revoke()
      }

      if (needsSessionNavigation) {
        // 이전 세션의 stale alert(로그아웃 안내 등)가 열려있으면 닫기 — 새 세션 네비게이션과 충돌 방지
        useAlertStore.getState().handleCancel()
        const st = useAuthStore.getState()
        navigateToSessionAfterCrossTabSync({
          user: st.user,
          currentClient: st.currentClient,
          pendingReagreeTermsList: st.pendingReagreeTermsList,
        })
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  /**
   * 다른 탭이 `setTokens`/로그인으로 AT만 갱신했을 때 — 메모리 AT만 동기화.
   *
   * Zustand setState **생략** 이유:
   * `auth-access-token` 변경은 항상 `auth-storage` 변경과 동시에 발생(setAuth·setTokens 모두
   * AT + persist를 함께 기록). `auth-storage` onStorage 핸들러가 localStorage에서 AT를 읽어
   * Zustand까지 동기화하므로 여기서 setState 중복 호출 불필요.
   *
   * setState를 호출하면 Zustand persist가 현재 탭 상태(구 clientNo 포함)를 auth-storage에
   * 재기록 → 조직 전환 탭의 새 clientNo를 구 clientNo로 덮어쓰는 bounce-back →
   * 전환 탭에서도 "다른 탭에서 접속 회사를 변경하였습니다" alert 발생하는 버그.
   */
  useEffect(() => {
    const onAccessTokenStorage = (e: StorageEvent) => {
      if (e.key !== AUTH_ACCESS_TOKEN_KEY || e.storageArea !== localStorage) return
      if (isAuthForeignKickedInThisTab()) return

      const v = e.newValue
      if (v != null && v.length > 0) {
        /**
         * `StorageEvent` 시점에 다른 탭이 이미 localStorage 에 AT를 썼다.
         * 여기서 다시 setItem 하면 상대 탭에 storage 이벤트가 연쇄 → 동일 값이라도
         * 환경에 따라 무한 ping-pong. 이 탭은 메모리(`getAccessToken` 캐시)만 맞춘다.
         */
        setAccessToken(v, { skipLocalStorage: true })
        return
      }
      setAccessToken(null, { skipLocalStorage: true })
    }

    window.addEventListener('storage', onAccessTokenStorage)
    return () => window.removeEventListener('storage', onAccessTokenStorage)
  }, [])

  return <>{children}</>
}
AuthInit.displayName = 'AuthInit'
