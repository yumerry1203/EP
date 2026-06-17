import { redirect } from '@tanstack/react-router'

import { useAuthStore } from '@/entities/auth/store'
import { type CurrentClient, mapServerUserRoleToUserRole } from '@/entities/auth/types'
import { env } from '@/shared/config/env'
import { ROLE_PERMISSIONS } from '@/shared/constants/permissions'
import { getMockAuthStateSync, isMockAuthEnabled } from '@/shared/lib/auth/mockAuth'
import { isAuthForeignKickedInThisTab, readAuthPersistSnapshotRaw } from '@/shared/lib/auth/storage'

/**
 * 가드 비활성화 — VITE_DISABLE_GUARDS=true 명시 시에만 비활성화.
 * 개발 환경에서도 가드가 기본 활성화되므로 스테이징 오배포 위험 없음.
 * 개발 중 가드 우회가 필요하면 .env.local에 VITE_DISABLE_GUARDS=true 추가.
 */
const GUARDS_DISABLED = env.VITE_DISABLE_GUARDS

/**
 * 동기 인증 상태 (persist 복원 전에도 사용)
 * - AT·RT persist 모두 local 기준. 스냅샷은 persist의 isAuthenticated·currentClient·userRole 동기 판별용
 * - userRole: persist 스냅샷 → 라이브 store fallback (가드 동기소스 통일)
 */
export const getAuthStateSync = (): {
  isAuthenticated: boolean
  currentClient: CurrentClient | null
  userRole: string | undefined
  /** 약관 재동의 대기(pendingReagreeTermsList 존재) — 동의 전까지 모든 인증 라우트 진입 차단 */
  reagreeRequired: boolean
} => {
  if (isMockAuthEnabled()) return getMockAuthStateSync()
  if (isAuthForeignKickedInThisTab()) {
    return {
      isAuthenticated: false,
      currentClient: null,
      userRole: undefined,
      reagreeRequired: false,
    }
  }
  const raw = readAuthPersistSnapshotRaw()
  if (raw) {
    try {
      const parsed = JSON.parse(raw)
      if (parsed?.state?.isAuthenticated === true) {
        const reagreeList = parsed?.state?.pendingReagreeTermsList
        return {
          isAuthenticated: true,
          currentClient: parsed?.state?.currentClient ?? null,
          userRole: parsed?.state?.user?.userRole as string | undefined,
          reagreeRequired: Array.isArray(reagreeList) && reagreeList.length > 0,
        }
      }
    } catch {
      // ignore
    }
  }
  const { isAuthenticated, currentClient, user, pendingReagreeTermsList } = useAuthStore.getState()
  return {
    isAuthenticated,
    currentClient,
    userRole: user?.userRole,
    reagreeRequired: (pendingReagreeTermsList?.length ?? 0) > 0,
  }
}

/**
 * 인증 가드
 * - 인증이 필요한 페이지에서 로그인 여부 체크 (동기 체크 포함, persist 복원 전에도 동작)
 * - 로그인되지 않은 경우 로그인 페이지로 리다이렉트
 */
export const authGuard = () => {
  if (GUARDS_DISABLED || isMockAuthEnabled()) return
  const { isAuthenticated } = getAuthStateSync()
  if (!isAuthenticated) throw redirect({ to: '/', search: { redirect: window.location.pathname } })
}

/**
 * 인증된 레이아웃 가드 (_authenticated용)
 * - 미인증 → 로그인(/)
 * - 인증됐지만 조직 미선택(currentClient 없음) → /auth/select-client
 */
export const authenticatedLayoutGuard = () => {
  if (GUARDS_DISABLED || isMockAuthEnabled()) return
  const { isAuthenticated, currentClient, userRole, reagreeRequired } = getAuthStateSync()
  if (!isAuthenticated) throw redirect({ to: '/', search: { redirect: window.location.pathname } })
  // 약관 재동의 게이트 — 동의 완료(pendingReagreeTermsList 비움) 전까지 다른 인증 화면 진입 차단
  if (reagreeRequired) throw redirect({ to: '/auth/terms-reagree' })
  if (currentClient == null) throw redirect({ to: '/auth/select-client' })
  /** USER(참가자): 웹 어드민 인증 구역 접근 불가 → 앱 안내 화면 */
  if (userRole && mapServerUserRoleToUserRole(userRole) === 'U') {
    throw redirect({ to: '/auth/result/$variant', params: { variant: 'access' } })
  }
}

/**
 * 권한 가드
 * - 특정 권한이 필요한 페이지에서 권한 체크
 * - userRole 미확인: 로그인 페이지로 리다이렉트 (returnTo 포함 — 로그인 후 복귀 지원)
 * - 권한이 없는 경우 403 페이지로 리다이렉트 (로그인은 되어 있으나 권한만 없음)
 */
export const permissionGuard = (requiredPermissions: string[]) => {
  if (GUARDS_DISABLED || isMockAuthEnabled()) return
  const { userRole } = getAuthStateSync()
  if (!userRole) throw redirect({ to: '/', search: { redirect: window.location.pathname } })
  const rolePermissions = ROLE_PERMISSIONS[mapServerUserRoleToUserRole(userRole)] ?? []
  const hasPermission = requiredPermissions.every((p) => rolePermissions.includes(p))
  if (!hasPermission) throw redirect({ to: '/error/403' })
}

/**
 * 게스트 가드
 * - 로그인하지 않은 사용자만 접근 가능한 페이지
 * - 로그인된 경우: currentClient 유무에 따라 /event/list 또는 /auth/select-client
 *
 * 동기 인증 상태는 getAuthStateSync() 단일 진입점 사용 (중복 제거).
 */
export const guestGuard = () => {
  if (GUARDS_DISABLED) return
  const { isAuthenticated, currentClient, userRole, reagreeRequired } = getAuthStateSync()
  if (!isAuthenticated) return
  // 약관 재동의 게이트 — 뒤로가기로 로그인(/)·게스트 화면에 닿아도 동의 전엔 재동의 화면으로 되돌림
  if (reagreeRequired) throw redirect({ to: '/auth/terms-reagree' })
  const hasClient = currentClient != null
  if (hasClient && userRole && mapServerUserRoleToUserRole(userRole) === 'U') {
    throw redirect({ to: '/auth/result/$variant', params: { variant: 'access' } })
  }
  throw redirect({ to: hasClient ? '/event/list' : '/auth/select-client' })
}
