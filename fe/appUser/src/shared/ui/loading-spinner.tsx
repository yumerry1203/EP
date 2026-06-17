import * as React from 'react'
import { ActivityIndicator, Modal, View } from 'react-native'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
interface LoadingSpinnerProps {
  /** 크기 */
  size?: 'sm' | 'md' | 'lg'
  /** 메시지 */
  message?: string
  /**
   * 전체 화면 오버레이 표시 여부
   * true 면 Modal을 사용해 화면 전체를 덮음
   */
  fullscreen?: boolean
  /** 추가 컨테이너 className */
  className?: string
}

const sizeMap: Record<'sm' | 'md' | 'lg', 'small' | 'large'> = {
  sm: 'small',
  md: 'small',
  lg: 'large',
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const LoadingSpinner = ({
  size = 'md',
  message,
  fullscreen = false,
  className,
}: LoadingSpinnerProps) => {
  const content = (
    <View className={cn('flex-col items-center justify-center gap-2', className)}>
      <ActivityIndicator size={sizeMap[size]} color={colors.primary} />
      {message && (
        <Text variant="m-11" className="text-muted-foreground mt-2">{message}</Text>
      )}
    </View>
  )

  if (fullscreen) {
    return (
      <Modal
        transparent
        visible
        animationType="fade"
        statusBarTranslucent
      >
        <View
          className="flex-1 items-center justify-center"
          style={{ backgroundColor: 'rgba(255, 255, 255, 0.8)' }}
        >
          {content}
        </View>
      </Modal>
    )
  }

  return content
}

LoadingSpinner.displayName = 'LoadingSpinner'
