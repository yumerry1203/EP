import { View } from 'react-native'

import { getRoleBadgeVariant } from '@/entities/user/roleBadge'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'
import { Text } from '@/shared/ui/text'

interface JoinedOrgCardProps {
  clientName: string
  orgnzName: string
  userRole: string
  userRoleName: string
  loading?: boolean
  disabled?: boolean
  onPress: () => void
}

/**
 * 가입 조직 카드 — `inviteStatus === 'A'` (정식 가입 완료) 항목 표시.
 * 회사명·역할 배지·조직명 + "바로가기" 버튼.
 */
export const JoinedOrgCard = ({
  clientName,
  orgnzName,
  userRole,
  userRoleName,
  loading,
  disabled,
  onPress,
}: JoinedOrgCardProps) => {
  return (
    <Card className="w-full">
      <CardHeader className="pb-0">
        <View className="flex-row items-center justify-between gap-2">
          <Text variant="m-11" className="flex-1 text-gray-3">
            {clientName}
          </Text>
          <Badge variant={getRoleBadgeVariant(userRole)}>{userRoleName}</Badge>
        </View>
        <Text variant="m-4" className="mt-1 text-gray-4">
          {orgnzName}
        </Text>
      </CardHeader>
      <CardContent className="pt-6">
        <Button
          className="w-full"
          variant="common"
          loading={loading}
          disabled={disabled}
          onPress={onPress}
        >
          바로가기
        </Button>
      </CardContent>
    </Card>
  )
}

JoinedOrgCard.displayName = 'JoinedOrgCard'
