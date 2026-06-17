import { ScrollView,View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'

import { useDesignScale } from '@/shared/lib/design-scale'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { useOrgWithdrawalPage } from '../useOrgWithdrawalPage'

export const OrgWithdrawalPage = () => {
  const { organizations, handleWithdrawalClick } = useOrgWithdrawalPage()
  const { sw } = useDesignScale()
  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerStyle={{ padding: sw(24), paddingBottom: sw(60) }}
      showsVerticalScrollIndicator={false}
    >
      {/* 상단 확인 섹션 */}
      <View className="items-center">
        <View className="items-center" style={{ marginBottom: sw(24), gap: sw(12) }}>
          {/* 체크마크 아이콘 */}
          <View className="rounded-full bg-primary items-center justify-center" style={{ width: sw(28), height: sw(28) }}>
            <Svg width={20} height={20} viewBox="0 0 20 20" fill="none">
              <Polyline
                points="3,10 8,15 17,5"
                stroke="white"
                strokeWidth={2.5}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </Svg>
          </View>
          {/* 안내 텍스트 */}
          <Text variant="title-3" className="text-foreground text-center">
            탈퇴 전 <Text variant="title-3" className="text-danger">꼭 확인해 주세요</Text>
          </Text>
        </View>

        {/* 정보 박스 */}
        <View className="bg-muted rounded-lg w-full" style={{ paddingVertical: sw(16), paddingHorizontal: sw(24), marginBottom: sw(40) }}>
          <View className="flex-row items-start" style={{ gap: sw(8) }}>
            <View className="rounded-full bg-gray-3 shrink-0" style={{ width: sw(4), height: sw(4), marginTop: sw(8) }} />
            <Text variant="m-9" className="text-gray-3 flex-1">
              탈퇴 신청 후에는 취소가 불가하며, 대표 관리자 승인 후 탈퇴가 완료됩니다.
            </Text>
          </View>
          <View className="flex-row items-start" style={{ gap: sw(8) }}>
            <View className="rounded-full bg-gray-3 shrink-0" style={{ width: sw(4), height: sw(4), marginTop: sw(8) }} />
            <Text variant="m-10" className="text-gray-3 flex-1">
              진행 중인 행사에 참가중으로 탈퇴가 불가합니다. 참가 취소 후 탈퇴 신청해 주세요.
            </Text>
          </View>
          <View className="flex-row items-start" style={{ gap: sw(8) }}>
            <View className="rounded-full bg-gray-3 shrink-0" style={{ width: sw(4), height: sw(4), marginTop: sw(8) }} />
            <Text variant="m-10" className="text-gray-3 flex-1">
              대표 관리자는 권한 위임 후 탈퇴 신청이 가능합니다.
            </Text>
          </View>
        </View>
      </View>

      {/* 조직 목록 */}
      <View style={{ gap: sw(16) }}>
        {organizations.map((org) => (
          <View
            key={org.id}
            className="bg-background rounded-xl p-6 border border-input"
          >
            {/* 조직 정보 */}
            <View className="flex-row items-center justify-between mb-2">
              <Text variant="m-10" className="text-gray-3">{org.organizationName}</Text>
              <Badge variant={org.roleVariant}>{org.role}</Badge>
            </View>
            <Text variant="m-4" className="text-foreground mb-6">
              {org.departmentName}
            </Text>
            {/* 탈퇴 신청 버튼 */}
            <Button
              variant={org.isWithdrawalDisabled ? 'muted' : 'common'}
              size="default"
              className="w-full"
              disabled={org.isWithdrawalDisabled}
              onPress={() => handleWithdrawalClick(org.id)}
            >
              조직 탈퇴 신청
            </Button>
          </View>
        ))}
      </View>
    </ScrollView>
  )
}

OrgWithdrawalPage.displayName = 'OrgWithdrawalPage'
