import IconNavArrowDown from '@assets/images/common/icon_nav_arrow_down.svg'
import { Pressable, View } from 'react-native'

import { shadows } from '@/shared/config/theme'

import { Text } from './text'

interface FloatingAnchorButtonProps {
  show: boolean
  onPress: () => void
  label: string
}

/**
 * 스크롤 앵커로 이동하는 플로팅 버튼 (RN)
 *
 * 세로 스크롤이 맨 위에 있을 때만 노출되며, 누르면 타깃 섹션으로 스크롤한다.
 */
export const FloatingAnchorButton = ({ show, onPress, label }: FloatingAnchorButtonProps) => {
  if (!show) return null

  return (
    <View className="absolute bottom-6 left-6 right-6">
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        accessibilityLabel={label}
        className="flex-row items-center justify-between bg-background border border-gray-3 rounded-full px-6 py-3.5"
        style={shadows.card}
      >
        <Text variant="m-10" className="text-foreground flex-1">{label}</Text>
        <IconNavArrowDown width={16} height={16} />
      </Pressable>
    </View>
  )
}

FloatingAnchorButton.displayName = 'FloatingAnchorButton'
