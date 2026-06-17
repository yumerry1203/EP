import { borderRadius, gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import * as React from 'react'
import { Pressable, StyleSheet, View, type ViewStyle } from 'react-native'

import { cn } from '@/shared/lib/utils'

import { Text } from './text'

/** Input 포커스·`Button` gradient variant 와 동일한 그라데이션 스트로크 */
const GRADIENT_STROKE = 2
const OUTER_RADIUS = borderRadius.md
const INNER_RADIUS = OUTER_RADIUS - GRADIENT_STROKE

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
export interface RadioCardItem {
  /**
   * 값
   */
  value: string
  /**
   * 라벨 텍스트
   */
  label: string
  /**
   * 아이콘 (React 노드)
   */
  icon?: React.ReactNode
  /**
   * 활성화(체크) 상태 아이콘
   */
  iconActive?: React.ReactNode
  /**
   * 부가 설명
   */
  description?: string
  /**
   * 비활성화
   */
  disabled?: boolean
}

export interface RadioCardGroupProps {
  /**
   * 라디오 카드 아이템 목록
   */
  items: RadioCardItem[]
  /**
   * 현재 선택된 값
   */
  value?: string
  /**
   * 값 변경 콜백
   */
  onChange?: (value: string) => void
  /**
   * 그리드 열 개수 (기본: 2)
   */
  columns?: 1 | 2 | 3 | 4
  /**
   * 추가 컨테이너 className
   */
  className?: string
  /**
   * 각 아이템 추가 className
   */
  itemClassName?: string
  /**
   * 전체 비활성화
   */
  disabled?: boolean
}

// ----------------------------------------------------------------
// 열 개수 → flex 스타일 매핑
// 참고: NativeWind에서 grid는 지원하지 않으므로 flexWrap + width 사용
// ----------------------------------------------------------------
/** 2열: %너비+gap 누적 시 잘림 방지 — flex 균등 분할 (성별 등) */
const columnWidthStyle: Record<1 | 2 | 3 | 4, ViewStyle> = {
  1: { width: '100%' },
  2: { flexGrow: 1, flexShrink: 1, flexBasis: 0, minWidth: 0 },
  3: { width: '31%' },
  4: { width: '23%' },
}

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
export const RadioCardGroup = ({
  items,
  value,
  onChange,
  columns = 2,
  className,
  itemClassName,
  disabled = false,
}: RadioCardGroupProps) => {
  const handleChange = (itemValue: string) => {
    if (!disabled) {
      onChange?.(itemValue)
    }
  }

  return (
    <View
      accessibilityRole="radiogroup"
      className={cn('flex-row flex-wrap gap-3', className)}
    >
      {items.map((item) => {
        const isChecked = value === item.value
        const isDisabled = item.disabled || disabled

        return (
          <Pressable
            key={item.value}
            onPress={() => !isDisabled && handleChange(item.value)}
            disabled={isDisabled}
            accessibilityRole="radio"
            accessibilityState={{ checked: isChecked, disabled: isDisabled }}
            accessibilityLabel={item.label}
            className={cn(
              'flex-col',
              isChecked ? 'overflow-hidden' : 'rounded-md',
              isDisabled && 'opacity-50',
              itemClassName,
            )}
            style={[
              columnWidthStyle[columns],
              isChecked && {
                borderRadius: OUTER_RADIUS,
                padding: 0,
              },
            ]}
          >
            {isChecked && (
              <LinearGradient
                colors={[gradientColors.primary[0], gradientColors.primary[1]]}
                start={{ x: 0, y: 0.5 }}
                end={{ x: 1, y: 0.5 }}
                pointerEvents="none"
                style={[StyleSheet.absoluteFillObject, { borderRadius: OUTER_RADIUS }]}
              />
            )}
            <View
              className={cn(
                'flex-col items-center justify-center bg-background p-4',
                !isChecked && 'border border-input rounded-md w-full',
                isChecked && 'self-stretch',
              )}
              style={
                isChecked
                  ? {
                      margin: GRADIENT_STROKE,
                      borderRadius: INNER_RADIUS,
                    }
                  : undefined
              }
            >
              {/* 아이콘 */}
              {(item.icon || item.iconActive) && (
                <View className="mb-1">
                  {isChecked && item.iconActive ? item.iconActive : item.icon}
                </View>
              )}

              {/* 라벨 */}
              <Text
                variant="m-10"
                className={cn(
                  'text-center',
                  isChecked ? 'text-foreground' : 'text-disabled-foreground',
                )}
              >
                {item.label}
              </Text>

              {/* 부가 설명 */}
              {item.description && (
                <Text variant="m-12" className="mt-1 text-muted-foreground text-center">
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

RadioCardGroup.displayName = 'RadioCardGroup'
