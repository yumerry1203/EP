import type { UserContextUser } from '@repo/api/auth'

import { Avatar, AvatarFallback } from '@/shared/ui/avatar'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/shared/ui/card'

import { UserRoleBadge } from './UserRoleBadge'

interface UserCardProps {
  user: UserContextUser
}

/**
 * 사용자 카드 컴포넌트 (Read-only)
 * FSD 원칙: entities/ui는 데이터 표시만, 비즈니스 로직 없음
 */
export const UserCard = ({ user }: UserCardProps) => {
  const getInitials = (name: string) => {
    return name
      .split(' ')
      .map((n) => n[0])
      .join('')
      .toUpperCase()
  }

  return (
    <Card>
      <CardHeader>
        <div className="flex items-center gap-4">
          <Avatar className="h-12 w-12">
            <AvatarFallback>{getInitials(user.userName)}</AvatarFallback>
          </Avatar>
          <div className="flex-1">
            <CardTitle className="text-title-6">{user.userName}</CardTitle>
            <CardDescription>{user.email}</CardDescription>
          </div>
          <UserRoleBadge userRole={user.userRole} />
        </div>
      </CardHeader>
      <CardContent>
        <div className="grid gap-2 text-body-5">
          {user.mobileNo && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">전화번호</span>
              <span>{user.mobileNo}</span>
            </div>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
UserCard.displayName = 'UserCard'
