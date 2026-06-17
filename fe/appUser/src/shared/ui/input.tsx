import IconInputEye from '@assets/images/common/icon_input_eye.svg'
import IconInputEyeOff from '@assets/images/common/icon_input_eye_off.svg'
import IconDelete from '@assets/images/icons/icon_delete.svg'
import { borderRadius, gradientColors, typography } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import React, { forwardRef, memo, useCallback, useEffect, useId, useMemo, useState } from 'react'
import { Platform, Pressable, StyleSheet, TextInput, type TextInputProps, View } from 'react-native'

import { colors } from '@/shared/config/theme'
import { cn } from '@/shared/lib/utils'

import { FieldError } from './field'

// TextInput은 커스텀 Text 컴포넌트가 아니므로 variant prop 불가 → StyleSheet로 폰트 적용
const FONT_FAMILY_MAP = {
  400: 'Pretendard-Regular',
  500: 'Pretendard-Medium',
  600: 'Pretendard-SemiBold',
  700: 'Pretendard-Bold',
} as const

const inputTypographyStyle = StyleSheet.create({
  base: {
    fontFamily: FONT_FAMILY_MAP[typography['m-11'].fontWeight as keyof typeof FONT_FAMILY_MAP],
  },
})

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------
type InputSize = 'default' | 'sm'

const CLEAR_ICON_SIZE = 16

/** 버튼 variant="gradient" 와 동일한 그라데이션 스트로크 두께 */
const GRADIENT_FOCUS_BORDER_WIDTH = 2

/** startIcon/endIcon 존재 시 TextInput 안쪽 여백 (아이콘 영역 침범 방지) */
const ICON_INNER_PADDING: Record<InputSize, number> = {
  default: 12,
  sm: 9,
}

/**
 * 일부 Android 등에서 A로 포커스 이동 시 B의 onBlur가 누락되어, 로컬 isFocused만으로는
 * 보더가 둘 다 활성처럼 보일 수 있음 → 마지막으로 포커스된 인풋만 UI 활성으로 본다.
 */
let lastGloballyFocusedInputId: string | null = null
const globalInputFocusListeners = new Set<() => void>()

const subscribeGlobalInputFocus = (onStoreChange: () => void) => {
  globalInputFocusListeners.add(onStoreChange)
  return () => {
    globalInputFocusListeners.delete(onStoreChange)
  }
}

const getGlobalInputFocusSnapshot = () => {
  return lastGloballyFocusedInputId
}

const publishGlobalInputFocus = (id: string | null) => {
  if (lastGloballyFocusedInputId === id) return
  lastGloballyFocusedInputId = id
  globalInputFocusListeners.forEach((listener) => listener())
}

export interface InputProps extends Omit<TextInputProps, 'style'> {
  /**
   * 크기
   */
  size?: InputSize
  /**
   * 에러 상태
   */
  error?: boolean
  /**
   * 에러 문구 (포커스 중에는 숨기고, 블러 후에만 표시)
   */
  errorMessage?: React.ReactNode
  /**
   * `FieldError`에 전달할 className
   */
  errorMessageClassName?: string
  /**
   * 입력창 아래·경고 문구 위에 삽입 (예: 비밀번호 조건 안내)
   */
  auxiliaryBelow?: React.ReactNode
  /**
   * 읽기 전용
   */
  readOnly?: boolean
  /**
   * 좌측 아이콘
   */
  startIcon?: React.ReactNode
  /**
   * 우측 아이콘
   */
  endIcon?: React.ReactNode
  /**
   * 지우기 버튼 표시 여부 (기본: 비밀번호 타입 아닐 때 자동)
   */
  clearable?: boolean
  /**
   * 비밀번호 타입 여부 (secureTextEntry 대신 사용)
   */
  isPassword?: boolean
  /**
   * 추가 컨테이너 className
   */
  containerClassName?: string
  /**
   * 추가 input className
   */
  className?: string
}

// ----------------------------------------------------------------
// X 아이콘 (app과 동일: 버튼 24px, 아이콘 16px)
// ----------------------------------------------------------------
const ClearIcon = () => (
  <IconDelete width={CLEAR_ICON_SIZE} height={CLEAR_ICON_SIZE} />
)
ClearIcon.displayName = 'ClearIcon'

const EyeIcon = ({ visible }: { visible: boolean }) =>
  visible ? (
    <IconInputEye width={24} height={24} />
  ) : (
    <IconInputEyeOff width={24} height={24} />
  )
EyeIcon.displayName = 'EyeIcon'

// ----------------------------------------------------------------
// 우측 버튼 그룹
// useSyncExternalStore 구독으로 포커스 전환마다 부모가 리렌더되므로 별도 memo로 분리
// ----------------------------------------------------------------
interface InputActionsProps {
  size: InputSize
  showPasswordToggle: boolean
  showPassword: boolean
  onTogglePassword: () => void
  showClearButton: boolean
  onClear: () => void
  endIcon?: React.ReactNode
}

const InputActions = memo(({
  size,
  showPasswordToggle,
  showPassword,
  onTogglePassword,
  showClearButton,
  onClear,
  endIcon,
}: InputActionsProps) => (
  <View className={cn('absolute flex-row items-center gap-0.5', size === 'sm' ? 'right-4' : 'right-6')}>
    {showPasswordToggle && (
      <Pressable
        onPress={onTogglePassword}
        accessibilityRole="button"
        accessibilityLabel={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
        className="items-center justify-center w-6 h-6"
      >
        <EyeIcon visible={showPassword} />
      </Pressable>
    )}
    {showClearButton && (
      <Pressable
        onPress={onClear}
        accessibilityRole="button"
        accessibilityLabel="입력 지우기"
        className="items-center justify-center w-6 h-6 rounded-full bg-point-gray"
      >
        <ClearIcon />
      </Pressable>
    )}
    {endIcon && (
      <View className="items-center justify-center">
        {endIcon}
      </View>
    )}
  </View>
))
InputActions.displayName = 'InputActions'

// ----------------------------------------------------------------
// Component
// ----------------------------------------------------------------
const Input = memo(
  forwardRef<TextInput, InputProps>(
    (
      {
        size = 'default',
        error = false,
        errorMessage,
        errorMessageClassName,
        auxiliaryBelow,
        readOnly = false,
        startIcon,
        endIcon,
        clearable,
        isPassword = false,
        value,
        onChangeText,
        onFocus,
        onBlur,
        editable,
        containerClassName,
        className,
        placeholder,
        ...props
      },
      ref,
    ) => {
      const [showPassword, setShowPassword] = useState(false)
      const focusInstanceId = useId()

      const [isActiveFocus, setIsActiveFocus] = useState(false)

      useEffect(() => {
        const unsubscribe = subscribeGlobalInputFocus(() => {
          setIsActiveFocus(getGlobalInputFocusSnapshot() === focusInstanceId)
        })
        return () => {
          unsubscribe()
          if (getGlobalInputFocusSnapshot() === focusInstanceId) {
            publishGlobalInputFocus(null)
          }
        }
        // focusInstanceId는 useId()로 생성되어 변하지 않으므로 마운트/언마운트에만 실행
      }, [focusInstanceId])

      const isEditable = editable !== false && !readOnly
      const hasValue = (value ?? '').length > 0

      // clearable 자동 판단 (비밀번호 타입이 아닌 일반 input은 자동 활성화)
      const shouldShowClearable =
        clearable !== undefined ? clearable : !isPassword && !readOnly
      const showClearButton = hasValue && isEditable && shouldShowClearable
      const showPasswordToggle = isPassword && !readOnly && isEditable

      const handleFocus = useCallback((e: Parameters<NonNullable<TextInputProps['onFocus']>>[0]) => {
        publishGlobalInputFocus(focusInstanceId)
        onFocus?.(e)
      }, [focusInstanceId, onFocus])

      const handleBlur = useCallback((e: Parameters<NonNullable<TextInputProps['onBlur']>>[0]) => {
        if (getGlobalInputFocusSnapshot() === focusInstanceId) {
          publishGlobalInputFocus(null)
        }
        onBlur?.(e)
      }, [focusInstanceId, onBlur])

      const handleClear = useCallback(() => {
        onChangeText?.('')
      }, [onChangeText])

      const handleTogglePassword = useCallback(() => {
        setShowPassword((prev) => !prev)
      }, [])

      // 컨테이너 레이아웃·모서리 (크기별)
      const sizeLayoutClass = size === 'sm' ? 'h-10 px-4' : 'h-14 px-6'
      const sizeOuterRadius = size === 'sm' ? borderRadius.sm : borderRadius.md
      const gradientInnerRadius = sizeOuterRadius - GRADIENT_FOCUS_BORDER_WIDTH

      // 포커스 중: 그라데이션만 · 경고 보더·문구는 블러 후(error일 때만)
      const hideErrorChromeWhileFocused = isActiveFocus && isEditable

      const showErrorChrome = Boolean(error) && !hideErrorChromeWhileFocused
      const borderClass = showErrorChrome
        ? 'border-danger'
        : isActiveFocus
          ? 'border-primary'
          : 'border-input'

      const showBundledFieldError = showErrorChrome && Boolean(errorMessage)

      // 좌측 패딩 (startIcon 여부)
      const paddingLeft = startIcon ? ICON_INNER_PADDING[size] : undefined

      // 우측 패딩 (버튼 존재 여부)
      const hasRightButtons = showClearButton || showPasswordToggle || !!endIcon
      const paddingRight = hasRightButtons ? ICON_INNER_PADDING[size] : undefined

      // RN Web: NativeWind h-14/h-10 className이 Web에서 rem 단위로 과대 적용되는 경우 방어
      // 표준 dp 값(56/40)을 style prop으로 명시 (className과 동일한 값)
      const containerHeight = size === 'sm' ? 40 : 56
      const webStyle = Platform.select({
        web: { minHeight: containerHeight, height: containerHeight } as const,
        default: undefined,
      })

      const shellCommonClass = useMemo(
        () => cn(
          'relative flex-row items-center bg-background',
          sizeLayoutClass,
          readOnly && 'bg-muted',
          !isEditable && 'bg-disabled opacity-60',
        ),
        [sizeLayoutClass, readOnly, isEditable],
      )

      // 포커스 시 LinearGradient ↔ View 로 갈아끼우면 TextInput이 재마운트되어 포커스가 풀리고
      // 다음 입력(예: 비밀번호)으로 넘어가는 현상이 있음 → 셸 트리는 고정하고 그라데이션만 레이어로 토글
      const ringHostStyle = useMemo(
        () => ({
          width: '100%' as const,
          borderRadius: sizeOuterRadius,
          overflow: 'hidden' as const,
          position: 'relative' as const,
        }),
        [sizeOuterRadius],
      )

      const shellStyle = useMemo(
        () => [
          webStyle,
          {
            margin: hideErrorChromeWhileFocused ? GRADIENT_FOCUS_BORDER_WIDTH : 0,
            borderRadius: hideErrorChromeWhileFocused ? gradientInnerRadius : sizeOuterRadius,
          },
        ],
        [webStyle, hideErrorChromeWhileFocused, gradientInnerRadius, sizeOuterRadius],
      )

      const gradientStyle = useMemo(
        () => [
          StyleSheet.absoluteFillObject,
          {
            borderRadius: sizeOuterRadius,
            opacity: hideErrorChromeWhileFocused ? 1 : 0,
          } as const,
        ],
        [sizeOuterRadius, hideErrorChromeWhileFocused],
      )

      return (
        <View className={cn('w-full', containerClassName)}>
          <View style={ringHostStyle}>
            <LinearGradient
              colors={[gradientColors.primary[0], gradientColors.primary[1]]}
              start={{ x: 0, y: 0.5 }}
              end={{ x: 1, y: 0.5 }}
              pointerEvents="none"
              style={gradientStyle}
            />
            <View
              style={shellStyle}
              className={cn(
                shellCommonClass,
                !hideErrorChromeWhileFocused && 'border',
                !hideErrorChromeWhileFocused && borderClass,
              )}
            >
              {/* 좌측 아이콘 */}
              {startIcon && (
                <View className="absolute left-4 items-center justify-center w-6 h-6">
                  {startIcon}
                </View>
              )}

              {/* TextInput */}
              <TextInput
                ref={ref}
                value={value}
                onChangeText={onChangeText}
                onFocus={handleFocus}
                onBlur={handleBlur}
                editable={isEditable}
                secureTextEntry={isPassword && !showPassword}
                placeholder={placeholder}
                placeholderTextColor={colors.gray1}
                style={[inputTypographyStyle.base, { paddingLeft, paddingRight }]}
                className={cn(
                  'flex-1 text-foreground bg-transparent p-0',
                  className,
                )}
                {...props}
              />

              {/* 우측 버튼 그룹 */}
              {(showPasswordToggle || showClearButton || endIcon) && (
                <InputActions
                  size={size}
                  showPasswordToggle={showPasswordToggle}
                  showPassword={showPassword}
                  onTogglePassword={handleTogglePassword}
                  showClearButton={showClearButton}
                  onClear={handleClear}
                  endIcon={endIcon}
                />
              )}
            </View>
          </View>
          {auxiliaryBelow}
          {showBundledFieldError ? (
            <FieldError className={errorMessageClassName}>{errorMessage}</FieldError>
          ) : null}
        </View>
      )
    },
  ),
)

Input.displayName = 'Input'

export { Input }
