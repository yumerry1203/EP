import { ROLE_PERMISSIONS } from '@/shared/constants/permissions'

import { useAuthStore } from './store'
import { mapServerUserRoleToUserRole } from './types'

/**
 * 권한 체크 훅 (auth 엔티티 - user 역할 기반)
 *
 * 사용처: widgets/guards, 라우트·UI 권한 분기
 */
export const usePermissions = () => {
  const user = useAuthStore((s) => s.user)

  /**
   * 사용자의 역할에 해당하는 권한 목록 조회
   */
  const getRolePermissions = (): string[] => {
    if (!user || !user.userRole) return []
    const code = mapServerUserRoleToUserRole(user.userRole)
    const perms = ROLE_PERMISSIONS[code]
    if (!perms && process.env.NODE_ENV === 'development') console.warn('Unknown role code:', code)
    return perms ?? []
  }

  const hasPermission = (permission: string): boolean =>
    getRolePermissions().includes(permission)

  const hasAllPermissions = (permissions: string[]): boolean =>
    permissions.every((p) => getRolePermissions().includes(p))

  const hasAnyPermission = (permissions: string[]): boolean =>
    permissions.some((p) => getRolePermissions().includes(p))

  const hasRole = (role: string): boolean => {
    if (!user || !user.userRole) return false
    return mapServerUserRoleToUserRole(user.userRole) === mapServerUserRoleToUserRole(role)
  }

  const hasAnyRole = (roles: string[]): boolean => {
    if (!user || !user.userRole) return false
    const userCode = mapServerUserRoleToUserRole(user.userRole)
    return roles.some((r) => mapServerUserRoleToUserRole(r) === userCode)
  }

  return {
    hasPermission,
    hasAllPermissions,
    hasAnyPermission,
    hasRole,
    hasAnyRole,
  }
}
