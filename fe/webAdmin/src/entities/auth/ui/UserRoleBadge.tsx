import { useCodeList } from '@repo/common-code'

import { Badge } from '@/shared/ui/badge'

import { mapServerUserRoleToUserRole } from '../types'

const ROLE_BADGE_VARIANT: Record<string, 'default' | 'secondary' | 'outline'> = {
  A: 'default',
  O: 'default',
  R: 'default',
  P: 'secondary',
}

interface UserRoleBadgeProps {
  /** 서버·스토어 userRole (codeId 또는 레거시 문자열 — `mapServerUserRoleToUserRole` 정규화) */
  userRole: string
  className?: string
}

/** 조직 권한(ROLE) 공통코드 라벨 배지 — Sidebar·UserCard 등 읽기 전용 표시 */
export const UserRoleBadge = ({ userRole, className }: UserRoleBadgeProps) => {
  const { map: role } = useCodeList('ROLE')
  const label = role[userRole]
  if (!label) return null

  const roleCode = mapServerUserRoleToUserRole(userRole)
  return (
    <Badge variant={ROLE_BADGE_VARIANT[roleCode] ?? 'outline'} className={className}>
      {label}
    </Badge>
  )
}
UserRoleBadge.displayName = 'UserRoleBadge'
