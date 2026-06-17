import * as React from 'react'
import { Platform, Pressable, View } from 'react-native'
import Svg, { Polyline } from 'react-native-svg'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Props
// ----------------------------------------------------------------
export interface CheckboxProps {
  /**
   * 체크 상태
   */
  checked?: boolean
  /**
   * 상태 변경 콜백
   */
  onValueChange?: (checked: boolean) => void
  /**
   * 에러 상태
   */
  error?: boolean
  /**
   * 비활성화
   */
  disabled?: boolean
  /**
   * 라벨 텍스트 또는 노드
   */
  label?: React.ReactNode
  /**
   * 추가 className (컨테이너)
   */
  className?: string
  /**
   * 추가 checkbox box className
   */
  boxClassName?: string
  /**
   * 접근성 레이블
   */
  accessibilityLabel?: string
}

// ----------------------------------------------------------------
// 체크 아이콘 (Svg — CONVENTION §10.3 유니코드/이모지 금지)
// ----------------------------------------------------------------
const CHECK_W = 12
const CheckMark = ({ disabled }: { disabled?: boolean }) => (
  <Svg width={CHECK_W} height={CHECK_W} viewBox="0 0 12 12" fill="none" accessible={false}>
    <Polyline
      points="1.5,6 4.75,9.25 10.25,2.75"
      stroke={disabled ? colors.disabledForeground2 : colors.primaryForeground}
      strokeWidth={1.85}
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </Svg>
)
CheckMark.displayName = 'CheckMark'

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
const Checkbox = ({
  checked,
  onValueChange,
  error = false,
  disabled = false,
  label,
  className,
  boxClassName,
  accessibilityLabel,
}: CheckboxProps) => {
  const [internalChecked, setInternalChecked] = React.useState(checked ?? false)

  // controlled/uncontrolled 지원
  React.useEffect(() => {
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
      accessibilityRole="checkbox"
      accessibilityState={{ checked: isChecked, disabled }}
      accessibilityLabel={
        accessibilityLabel ??
        (typeof label === 'string' ? label : undefined)
      }
      className={cn(
        'flex-row items-center gap-3',
        disabled && 'opacity-50',
        className,
      )}
    >
      {/* 체크박스 UI — RN Web: theme.extend 미적용 시 w-20=5rem(80px) 과대 적용 방지 */}
      <View
        style={Platform.select({
          web: { width: 20, height: 20, minWidth: 20, minHeight: 20 } as const,
          default: undefined,
        })}
        className={cn(
          'w-5 h-5 rounded-sm border items-center justify-center',
          isChecked
            ? disabled
              ? 'bg-disabled border-input'
              : 'bg-primary border-primary'
            : 'bg-background border-input',
          error && !isChecked && 'border-danger',
          boxClassName,
        )}
      >
        {isChecked && <CheckMark disabled={disabled} />}
      </View>

      {/* 라벨 */}
      {label &&
        (typeof label === 'string' ? (
          <Text
            variant="m-10"
            className={cn(
              'text-gray-3',
              disabled && 'text-disabled-foreground',
            )}
          >
            {label}
          </Text>
        ) : (
          label
        ))}
    </Pressable>
  )
}

Checkbox.displayName = 'Checkbox'

export { Checkbox }
