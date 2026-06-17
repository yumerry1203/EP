import * as React from 'react'
import { View, type ViewProps } from 'react-native'

import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Variant 타입
// ----------------------------------------------------------------
export type BadgeVariant =
  | 'default'
  | 'disabled'
  | 'outline'
  | 'primary'
  | 'primary-light'
  | 'primary-outline'
  | 'secondary'
  | 'secondary-light'
  | 'secondary-outline'
  | 'common'
  | 'common-outline'
  | 'success'
  | 'danger'
  // 하위 호환 (기존 코드)
  | 'greenDeep'
  | 'greenLight'
  | 'greenBorder'
  | 'blueDeep'
  | 'blueLight'
  | 'blueBorder'
  | 'gray'
  | 'green'

// ----------------------------------------------------------------
// 스타일 맵
// ----------------------------------------------------------------
const variantContainerClass: Record<BadgeVariant, string> = {
  default: 'bg-disabled border-transparent',
  disabled: 'bg-disabled border-transparent opacity-60',
  outline: 'border border-gray-2 bg-transparent',
  primary: 'bg-primary border-transparent',
  'primary-light': 'bg-primary-10 border-transparent',
  'primary-outline': 'border border-primary bg-transparent',
  secondary: 'bg-secondary border-transparent',
  'secondary-light': 'bg-secondary-10 border-transparent',
  'secondary-outline': 'border border-secondary bg-transparent',
  common: 'bg-gray-4 border-transparent',
  'common-outline': 'border border-gray-4 bg-transparent',
  success: 'bg-point-success border-transparent',
  danger: 'bg-danger border-transparent',
  // 하위 호환
  greenDeep: 'bg-primary border-transparent',
  greenLight: 'bg-primary-10 border-transparent',
  greenBorder: 'border border-primary bg-transparent',
  blueDeep: 'bg-secondary border-transparent',
  blueLight: 'bg-secondary-10 border-transparent',
  blueBorder: 'border border-secondary bg-transparent',
  gray: 'bg-disabled border-transparent',
  green: 'bg-secondary-10 border-transparent',
}

const variantTextClass: Record<BadgeVariant, string> = {
  default: 'text-gray-3',
  disabled: 'text-gray-1',
  outline: 'text-gray-3',
  primary: 'text-white',
  'primary-light': 'text-primary',
  'primary-outline': 'text-primary',
  secondary: 'text-white',
  'secondary-light': 'text-secondary',
  'secondary-outline': 'text-secondary',
  common: 'text-white',
  'common-outline': 'text-gray-4',
  success: 'text-white',
  danger: 'text-white',
  // 하위 호환
  greenDeep: 'text-white',
  greenLight: 'text-primary',
  greenBorder: 'text-primary',
  blueDeep: 'text-white',
  blueLight: 'text-secondary',
  blueBorder: 'text-secondary',
  gray: 'text-gray-3',
  green: 'text-secondary',
}

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface BadgeProps extends Omit<ViewProps, 'style'> {
  variant?: BadgeVariant
  className?: string
  textClassName?: string
  children?: React.ReactNode
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const Badge = React.forwardRef<View, BadgeProps>(
  ({ className, textClassName, variant = 'default', children, ...props }, ref) => {
    return (
      <View
        ref={ref}
        className={cn(
          'flex-row items-center rounded-sm px-2 py-1',
          variantContainerClass[variant],
          className,
        )}
        {...props}
      >
        {typeof children === 'string' ? (
          <Text
            variant="body-5"
            className={cn(
              variantTextClass[variant],
              textClassName,
            )}
          >
            {children}
          </Text>
        ) : (
          children
        )}
      </View>
    )
  },
)

Badge.displayName = 'Badge'
