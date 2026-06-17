import { ScrollView, View } from 'react-native'

import { cn } from '@/shared/lib/utils'
import { Badge } from '@/shared/ui/badge'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { useOrgChangePage } from '../useOrgChangePage'
import { OrgChangePageSkeleton } from './OrgChangePageSkeleton'

export const OrgChangePage = () => {
  const { organizations, isLoading, handleChangeClick } = useOrgChangePage()

  if (isLoading) {
    return <OrgChangePageSkeleton />
  }

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ padding: 24, paddingTop: 16, paddingBottom: 40, width: '100%', maxWidth: 440, alignSelf: 'center' }}
        showsVerticalScrollIndicator={false}
      >
        <Text variant="m-8" className="text-gray-3 mb-6">
          조직을 변경하시면 선택한 조직의 행사 화면으로 이동합니다.
        </Text>

        <View className="gap-4">
        {organizations.map((org) => (
          <View
            key={org.id}
            className={cn('rounded-xl p-6',
              org.isCurrentOrganization
                ? 'border-2 border-primary bg-primary-10'
                : 'border border-input bg-background'
            )}
          >
            <View className="flex-row items-center justify-between mb-2">
              <Text variant="m-10" className="text-gray-3">{org.organizationName}</Text>
              <Badge variant={org.roleVariant}>{org.role}</Badge>
            </View>
            <Text variant="m-4" className="text-foreground mb-6">{org.departmentName}</Text>
            <Button
              variant={org.isCurrentOrganization ? 'muted' : 'common'}
              size="default"
              className="w-full"
              disabled={org.isCurrentOrganization}
              onPress={() => handleChangeClick(org.id)}
            >
              변경하기
            </Button>
          </View>
        ))}
        </View>
      </ScrollView>
    </View>
  )
}

OrgChangePage.displayName = 'OrgChangePage'
