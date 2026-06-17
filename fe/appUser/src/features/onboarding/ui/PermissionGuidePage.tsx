import IconAlram from '@assets/images/icons/icon_alram.svg'
import IconPlace from '@assets/images/icons/icon_place.svg'
import { useCallback } from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { requestPushPermission } from '@/features/onboarding/permission'
import { useDesignScale } from '@/shared/lib/design-scale'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

interface PermissionGuidePageProps {
  onConfirm: () => void
}

export const PermissionGuidePage = ({ onConfirm }: PermissionGuidePageProps) => {
  const { bottom } = useSafeAreaInsets()
  const { sw } = useDesignScale()

  const handleConfirm = useCallback(async () => {
    await requestPushPermission()
    onConfirm()
  }, [onConfirm])

  return (
    <View className="flex-1 bg-background">
      <View className="flex-1 px-6 justify-center">
        <Text variant="m-2" className="text-foreground">
          {'모꼬지 서비스를\n'}
          {'안전하고 편리하게 이용하기 위해\n'}
          <Text variant="m-2" className="text-primary">아래 접근 권한을 허용</Text>
          {' 해 주세요.'}
        </Text>

        <View className="gap-5" style={{ marginTop: sw(60) }}>
          {/* 알림 */}
          <View className="flex-row gap-4">
            <View className="shrink-0 w-14 h-14 rounded-full bg-muted items-center justify-center">
              <IconAlram width={32} height={32} />
            </View>
            <View className="flex-1">
              <Text variant="m-6" className="text-foreground">알림</Text>
              <Text variant="m-8" className="text-gray-3 mt-4">
                {'모꼬지 서비스를 내 행사 알림메시지를\n수신하는데 사용'}
              </Text>
            </View>
          </View>

          {/* 위치 */}
          <View className="flex-row gap-4">
            <View className="shrink-0 w-14 h-14 rounded-full bg-muted items-center justify-center">
            <IconPlace width={32} height={32} />
            </View>
            <View className="flex-1">
              <Text variant="m-6" className="text-foreground">위치 (선택)</Text>
              <Text variant="m-8" className="text-gray-3 mt-4">행사 세부 일정 위치 정보 지도 보기</Text>
            </View>
          </View>
        </View>

        <View className="h-px bg-input" style={{ marginTop: sw(40) }} />
        <View className="gap-2" style={{ marginTop: sw(24) }}>
          <Text variant="m-11" className="text-gray-2">
            - 기종별로 선택적 접근 권한 항목이 상이할 수 있습니다.
          </Text>
          <Text variant="m-11" className="text-gray-2">
            - 접근 권한에 동의하지 않아도 서비스를 이용할 수 있으나 일부 기능 사용에 제한이 있을 수 있습니다.
          </Text>
        </View>
      </View>

      <View style={{ paddingBottom: Math.max(bottom, 16) }} className="bg-background">
        <Button size="lg" variant="gradient" className="w-full rounded-none" onPress={() => void handleConfirm()}>
          확인
        </Button>
      </View>
    </View>
  )
}

PermissionGuidePage.displayName = 'PermissionGuidePage'
