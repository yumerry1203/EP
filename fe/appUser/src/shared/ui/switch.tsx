import React, { useEffect, useState } from 'react'
import { Pressable, View } from 'react-native'

import { shadows } from '@/shared/config/theme'
import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface SwitchProps {
  /**
   * 스위치 상태
   */
  checked?: boolean
  /**
   * 상태 변경 콜백
   */
  onValueChange?: (checked: boolean) => void
  /**
   * 비활성화
   */
  disabled?: boolean
  /**
   * 라벨 텍스트
   */
  label?: string
  /**
   * 추가 className (컨테이너)
   */
  className?: string
  /**
   * 접근성 레이블
   */
  accessibilityLabel?: string
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
const Switch = ({
  checked,
  onValueChange,
  disabled = false,
  label,
  className,
  accessibilityLabel,
}: SwitchProps) => {
  const [internalChecked, setInternalChecked] = useState(checked ?? false)
  const { sw } = useDesignScale()
  useEffect(() => {
    if (checked !== undefined) {
      setInternalChecked(checked)
    }
  }, [checked])

  const isChecked = checked !== undefined ? checked : internalChecked

  const handlePress = () => {
    if (disabled) return
    const next = !isChecked
    if (checked === undefined) {
      setInternalChecked(next)
    }
    onValueChange?.(next)
  }

  return (
    <Pressable
      onPress={handlePress}
      disabled={disabled}
      accessibilityRole="switch"
      accessibilityState={{ checked: isChecked, disabled }}
      accessibilityLabel={accessibilityLabel ?? label}
      className={cn(
        'flex-row items-center gap-2',
        disabled && 'opacity-50',
        className,
      )}
    >
      {/* Track */}
      <View
        className={cn(
          'relative rounded-full transition-colors',
          isChecked ? 'bg-primary' : 'bg-input',
        )}
        style={{ width: sw(44), height: sw(24) }}
      >
        {/* Thumb */}
        <View
          className="absolute top-0.5 rounded-full bg-background"
          style={[shadows.sm, { left: isChecked ? sw(22) : sw(2),width: sw(20),height: sw(20) }]}
        />
      </View>

      {/* 라벨 */}
      {label && (
        <Text variant="m-11" className="text-foreground">
          {label}
        </Text>
      )}
    </Pressable>
  )
}

Switch.displayName = 'Switch'

export { Switch }
