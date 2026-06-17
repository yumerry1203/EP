import { useCodeList } from '@repo/common-code'
import { Pressable, ScrollView, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { useProfilePage } from '../useProfilePage'
import { ProfilePageSkeleton } from './ProfilePageSkeleton'

interface ProfileFieldProps {
  label: string
  value?: string | React.ReactNode
  action?: React.ReactNode
}

const ProfileField = ({ label, value, action }: ProfileFieldProps) => (
  <View className="flex-row items-center justify-between">
    <Text variant="m-7" className="text-gray-2">{label}</Text>
    {value && (
      <View className="flex-1">
        {typeof value === 'string' ? (
          <Text variant="m-6" className="text-foreground text-right">{value}</Text>
        ) : (
          value
        )}
      </View>
    )}
    {action && <View>{action}</View>}
  </View>
)

export const ProfilePage = () => {
  const { profileInfo, isLoading, handleEditClick, handlePasswordChangeClick } = useProfilePage()
  const { map: genderMap } = useCodeList('GENDER')
  const { sw } = useDesignScale()
  if (isLoading) {
    return <ProfilePageSkeleton />
  }
  if (!profileInfo) {
    return null
  }

  const genderLabel = genderMap[profileInfo.genderCode] ?? ''

  return (
    <View className="flex-1 bg-background">
      <ScrollView
        className="flex-1 bg-background"
        contentContainerStyle={{ padding: sw(24), paddingBottom: sw(36) }}
        showsVerticalScrollIndicator={false}
      >
      {/* 기본 정보 섹션 */}
      <View>
        <Text variant="m-4" className="text-foreground mb-6">기본 정보</Text>
        <View className="gap-4">
          <ProfileField label="이름" value={profileInfo.name} />
          <ProfileField label="이메일 주소(ID)" value={profileInfo.email} />
          <ProfileField label="휴대전화번호" value={profileInfo.phone} />
          <ProfileField label="성별" value={genderLabel} />
          <ProfileField
            label="비밀번호"
            action={
              <Pressable onPress={handlePasswordChangeClick} hitSlop={8} accessibilityRole="button" accessibilityLabel="비밀번호 변경">
                <Text variant="m-11" className="text-primary underline">변경하기</Text>
              </Pressable>
            }
          />
        </View>
        <Button variant="common" size="default" className="w-full h-12 mt-6" onPress={handleEditClick}>
          수정
        </Button>
      </View>

      <View className="h-px bg-input "style={{ marginVertical: sw(40) }} />

      {/* 소속 조직 정보 섹션 */}
      <View>
        <Text variant="m-4" className="text-foreground mb-6">소속 조직 정보</Text>
        <View className="gap-4">
          <ProfileField label="조직" value={profileInfo.department} />
          <ProfileField label="직급" value={profileInfo.position} />
          <ProfileField label="직책" value={profileInfo.role} />
        </View>
      </View>
      </ScrollView>
    </View>
  )
}

ProfilePage.displayName = 'ProfilePage'
