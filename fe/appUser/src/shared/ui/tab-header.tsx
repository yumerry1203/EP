import * as React from 'react'
import { View } from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

export interface TabHeaderProps {
  title: string
  rightAction?: React.ReactNode
  className?: string
}

/**
 * 탭 화면용 상단 헤더 (뒤로가기 없음)
 * app의 Header 컴포넌트 대응
 */
export const TabHeader = ({ title, rightAction, className }: TabHeaderProps) => {
  const insets = useSafeAreaInsets()
  const { sw } = useDesignScale()
  return (
    <View
      className={cn(
        'flex w-full bg-background',
        rightAction ? 'flex-row items-end justify-between' : 'flex-col justify-end',
        className
      )}
      style={{ height: insets.top + sw(60), paddingHorizontal: sw(24) }}
      accessibilityRole="header"
    >
      <Text variant="title-4" className="text-foreground">
        {title}
      </Text>
      {rightAction && <View style={{ marginBottom: sw(8) }}>{rightAction}</View>}
    </View>
  )
}

TabHeader.displayName = 'TabHeader'
