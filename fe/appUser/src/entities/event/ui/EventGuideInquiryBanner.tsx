import IconBack from '@assets/images/icons/icon_back.svg'
import IconMegaphone from '@assets/images/icons/icon_megaphone.svg'
import { Pressable, View } from 'react-native'

import { haptic } from '@/shared/lib/haptic'
import { Text } from '@/shared/ui/text'

interface Props {
  onPress: () => void
}

/**
 * 행사 안내 및 연락처 진입 배너
 * 탭 시 `EventGuideInquiryModal` 오픈.
 */
export const EventGuideInquiryBanner = ({ onPress }: Props) => {
  const handlePress = () => {
    haptic.press()
    onPress()
  }

  return (
    <Pressable
      onPress={handlePress}
      accessibilityRole="button"
      accessibilityLabel="행사 안내 및 연락처 열기"
      className="flex-row items-center gap-3 px-6 py-3 rounded-xl bg-primary-10"
    >
      <View style={{ transform: [{ scaleX: -1 }] }}>
        <IconMegaphone width={32} height={32} />
      </View>
      <Text variant="m-7" className="flex-1 text-foreground">
        행사 안내 및 연락처
      </Text>
      <IconBack
        width={16}
        height={16}
        style={{ transform: [{ rotate: '180deg' }] }}
      />
    </Pressable>
  )
}

EventGuideInquiryBanner.displayName = 'EventGuideInquiryBanner'
