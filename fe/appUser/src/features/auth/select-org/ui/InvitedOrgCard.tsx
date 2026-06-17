import { View } from 'react-native'

import { getRoleBadgeVariant } from '@/entities/user/roleBadge'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Card, CardContent, CardHeader } from '@/shared/ui/card'
import { Text } from '@/shared/ui/text'

interface InvitedOrgCardProps {
  clientName: string
  orgnzName: string
  userRole: string
  userRoleName: string
  /** 초대 토큰 만료일 (YYYYMMDD 8자) — UI 에서 YYYY.MM.DD 로 표기 */
  tokenExpireDate?: string | null
  /** "초대 수락" 버튼 loading (수락 호출 중) */
  acceptLoading?: boolean
  /** "초대 거절" 버튼 loading (거절 호출 중) */
  rejectLoading?: boolean
  /** 페이지 전체 액션 진행 중 비활성화 */
  disabled?: boolean
  onAccept: () => void
  onReject: () => void
}

/**
 * 초대된 조직 카드 — `inviteStatus === 'W'` (수락 대기) 항목 표시.
 * 회사명·역할 배지·조직명·유효기간 + "초대 거절" / "초대 수락" 버튼.
 */
export const InvitedOrgCard = ({
  clientName,
  orgnzName,
  userRole,
  userRoleName,
  tokenExpireDate,
  acceptLoading,
  rejectLoading,
  disabled,
  onAccept,
  onReject,
}: InvitedOrgCardProps) => {
  const expireDisplay = formatExpireDate(tokenExpireDate)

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
        {expireDisplay !== '' && (
          <View className="flex-row items-center gap-3 mt-4">
            <Text variant="m-11" className="text-gray-1">
              유효기간
            </Text>
            <Text variant="m-11" className="text-primary">
              {expireDisplay}
            </Text>
          </View>
        )}
      </CardHeader>
      <CardContent className="pt-6">
        <View className="flex-row gap-2">
          <Button
            className="flex-1"
            variant="common"
            disabled={disabled}
            loading={rejectLoading}
            onPress={onReject}
          >
            초대 거절
          </Button>
          <Button
            className="flex-1"
            disabled={disabled}
            loading={acceptLoading}
            onPress={onAccept}
          >
            초대 수락
          </Button>
        </View>
      </CardContent>
    </Card>
  )
}

InvitedOrgCard.displayName = 'InvitedOrgCard'

/**
 * 초대 토큰 만료일 YYYYMMDD → YYYY.MM.DD.
 * 잘못된 길이는 원문 그대로(있으면) 반환, null/undefined/빈 문자열은 빈 문자열.
 */
const formatExpireDate = (raw: string | null | undefined): string => {
  if (!raw) return ''
  if (raw.length === 8) {
    return `${raw.slice(0, 4)}.${raw.slice(4, 6)}.${raw.slice(6, 8)}`
  }
  return raw
}
