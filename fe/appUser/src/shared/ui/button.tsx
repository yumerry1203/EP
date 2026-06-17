import { gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import * as React from 'react'
import {
  ActivityIndicator,
  Pressable,
  type PressableProps,
  StyleSheet,
  View,
} from 'react-native'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Variant 타입
// ----------------------------------------------------------------
type ButtonVariant =
  | 'default'
  | 'gradient'
  | 'secondary'
  | 'danger'
  | 'outline'
  | 'common'
  | 'muted'
  | 'ghost'

type ButtonSize = 'sm' | 'default' | 'lg' | 'icon'

// ----------------------------------------------------------------
// 스타일 맵 (NativeWind className)
// ----------------------------------------------------------------
const variantContainerClass: Record<ButtonVariant, string> = {
  default: 'bg-primary',
  gradient: 'bg-transparent',
  secondary: 'bg-primary-10',
  danger: 'bg-danger',
  outline: 'border border-primary bg-background',
  common: 'border border-gray-4 bg-background',
  muted: 'border border-input bg-background',
  ghost: 'bg-transparent',
}

const variantTextClass: Record<ButtonVariant, string> = {
  default: 'text-white',
  gradient: 'text-white',
  secondary: 'text-primary',
  danger: 'text-white',
  outline: 'text-primary',
  common: 'text-gray-4',
  muted: 'text-gray-2',
  ghost: 'text-foreground',
}

const sizeContainerClass: Record<ButtonSize, string> = {
  sm: 'h-7 px-3 rounded-sm',
  default: 'h-10 px-4 rounded-sm',
  lg: 'h-14 px-4 rounded-md',
  icon: 'h-10 w-10 rounded-md',
}

const sizeVariant: Record<ButtonSize, import('@repo/design-token/tokens').TypographyKey> = {
  sm: 'body-7',
  default: 'm-10',
  lg: 'm-6',
  icon: 'm-10',
}

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface ButtonProps extends Omit<PressableProps, 'style'> {
  /**
   * 버튼 스타일 변형
   */
  variant?: ButtonVariant
  /**
   * 버튼 크기
   */
  size?: ButtonSize
  /**
   * 로딩 상태
   */
  loading?: boolean
  /**
   * 버튼 레이블 (children 대신 단순 문자열을 사용할 때)
   */
  children?: React.ReactNode
  /**
   * 추가 컨테이너 className
   */
  className?: string
  /**
   * 추가 텍스트 className
   */
  textClassName?: string
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
const ButtonInner = React.forwardRef<View, ButtonProps>((
  {
    variant = 'default',
    size = 'default',
    loading = false,
    disabled,
    children,
    className,
    textClassName,
    onPress,
    ...props
  },
  ref,
) => {
    const isDisabled = disabled || loading
    const showGradient = variant === 'gradient' && !isDisabled

    return (
      <Pressable
        ref={ref}
        disabled={isDisabled}
        onPress={onPress}
        accessibilityRole="button"
        accessibilityState={{ disabled: isDisabled, busy: loading }}
        className={cn(
          'flex-row items-center justify-center',
          variantContainerClass[variant],
          sizeContainerClass[size],
          variant === 'gradient' && 'overflow-hidden',
          isDisabled && 'bg-disabled border-disabled opacity-60',
          className,
        )}
        {...props}
      >
        {showGradient && (
          <LinearGradient
            colors={[gradientColors.primary[0], gradientColors.primary[1]]}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={StyleSheet.absoluteFill}
            pointerEvents="none"
          />
        )}
        {loading ? (
          <>
            <ActivityIndicator
              size="small"
              color={variant === 'default' || variant === 'gradient' || variant === 'danger' || variant === 'secondary' ? colors.primaryForeground : colors.primary}
              style={{ marginRight: 2 }}
            />
            {typeof children === 'string' ? (
              <Text
                variant={sizeVariant[size]}
                className={cn(
                  variantTextClass[variant],
                  isDisabled && 'text-disabled-foreground',
                  textClassName,
                )}
              >
                {children}
              </Text>
            ) : (
              children
            )}
          </>
        ) : typeof children === 'string' ? (
          <Text
            variant={sizeVariant[size]}
            className={cn(
              variantTextClass[variant],
              isDisabled && 'text-disabled-foreground',
              textClassName,
            )}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </Pressable>
    )
  }
)
ButtonInner.displayName = 'ButtonInner'

const Button = React.memo(ButtonInner)
Button.displayName = 'Button'

export { Button }
