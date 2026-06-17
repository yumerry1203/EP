import * as React from 'react'
import { Pressable, View } from 'react-native'

import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
export interface RadioItem {
  /** 값 */
  value: string
  /** 라벨 텍스트 */
  label: string
  /** 부가 설명 */
  description?: string
  /** 비활성화 */
  disabled?: boolean
}

export interface RadioGroupProps {
  /** 라디오 아이템 목록 */
  items: RadioItem[]
  /** 현재 선택된 값 */
  value?: string
  /** 값 변경 콜백 */
  onChange?: (value: string) => void
  /**
   * 레이아웃 타입
   * - default: 기본 가로 나열 (라디오 + 라벨)
   * - list: 카드 리스트 스타일 (full-width 박스)
   */
  variant?: 'default' | 'list'
  /** 그룹 추가 className */
  className?: string
  /** 아이템 추가 className */
  itemClassName?: string
  /** 전체 비활성화 */
  disabled?: boolean
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const Radio = ({
  items,
  value,
  onChange,
  variant = 'default',
  className,
  itemClassName,
  disabled = false,
}: RadioGroupProps) => {
  const handleChange = (itemValue: string) => {
    if (!disabled) {
      onChange?.(itemValue)
    }
  }

  return (
    <View
      accessibilityRole="radiogroup"
      className={cn(
        'flex-col',
        variant === 'list' ? 'gap-4' : 'gap-5',
        className,
      )}
    >
      {items.map((item) => {
        const isChecked = value === item.value
        const isDisabled = disabled || item.disabled

        return (
          <Pressable
            key={item.value}
            onPress={() => !isDisabled && handleChange(item.value)}
            disabled={isDisabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: isChecked, disabled: isDisabled }}
            accessibilityLabel={item.label}
            className={cn(
              'flex-row items-center',
              variant === 'list'
                ? cn(
                    'rounded-lg border-2 p-7',
                    isChecked ? 'border-primary' : 'border-input',
                    'gap-4',
                  )
                : 'gap-3',
              isDisabled && 'opacity-50',
              itemClassName,
            )}
          >
            {/* 라디오 원형 인디케이터 */}
            <View
              className={cn(
                'w-5 h-5 rounded-full border-2 items-center justify-center bg-background',
                isChecked ? 'border-primary' : 'border-input',
              )}
            >
              {isChecked && (
                <View className="w-2.5 h-2.5 rounded-full bg-primary" />
              )}
            </View>

            {/* 라벨 + 설명 */}
            <View className="flex-col gap-0.5 flex-1">
              <Text
                variant={variant === 'list' ? 'm-6' : 'm-10'}
                className="text-foreground"
              >
                {item.label}
              </Text>
              {item.description && (
                <Text variant="m-12" className="text-gray-1">
                  {item.description}
                </Text>
              )}
            </View>
          </Pressable>
        )
      })}
    </View>
  )
}

Radio.displayName = 'Radio'
