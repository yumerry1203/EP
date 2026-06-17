import * as React from 'react'
import { StyleProp, View, type ViewProps, ViewStyle } from 'react-native'

import { cn } from '@/shared/lib/utils'

import { Text } from './text'

// ----------------------------------------------------------------
// Field (그룹 컨테이너)
// ----------------------------------------------------------------
interface FieldProps extends Omit<ViewProps, 'style'> {
  /**
   * 레이아웃 방향
   * - vertical: 세로 (기본)
   * - horizontal: 가로
   */
  orientation?: 'vertical' | 'horizontal'
  className?: string
  style?: StyleProp<ViewStyle>
}

const Field = React.forwardRef<View, FieldProps>(
  ({ className, orientation = 'vertical', style, ...props }, ref) => {
    return (
      <View
        ref={ref}
        className={cn(
          'w-full',
          orientation === 'vertical' ? 'flex-col' : 'flex-row items-start gap-1',
          className,
        )}
        style={style}
        {...props}
      />
    )
  },
)
Field.displayName = 'Field'

// ----------------------------------------------------------------
// FieldLabel
// ----------------------------------------------------------------
interface FieldLabelProps {
  children?: React.ReactNode
  className?: string
}

const FieldLabel = ({ children, className }: FieldLabelProps) => {
  return (
    <Text
      variant="m-10"
      className={cn('text-foreground mb-2', className)}
    >
      {children}
    </Text>
  )
}
FieldLabel.displayName = 'FieldLabel'

// ----------------------------------------------------------------
// FieldDescription
// ----------------------------------------------------------------
interface FieldDescriptionProps {
  children?: React.ReactNode
  className?: string
}

const FieldDescription = ({ children, className }: FieldDescriptionProps) => {
  return (
    <Text
      variant="m-12"
      className={cn('text-gray-2 mt-2', className)}
    >
      {children}
    </Text>
  )
}
FieldDescription.displayName = 'FieldDescription'

// ----------------------------------------------------------------
// FieldError
// ----------------------------------------------------------------
interface FieldErrorProps {
  children?: React.ReactNode
  /**
   * react-hook-form 에러 객체 배열
   * errors={[errors.fieldName]}
   */
  errors?: ({ message?: string } | undefined)[]
  className?: string
}

const FieldError = ({ className, children, errors }: FieldErrorProps) => {
  const content = React.useMemo(() => {
    if (children) {
      return children
    }
    if (!errors?.length) {
      return null
    }
    // 중복 메시지 제거
    const uniqueErrors = [
      ...new Map(errors.map((error) => [error?.message, error])).values(),
    ]
    if (uniqueErrors.length === 1) {
      return uniqueErrors[0]?.message ?? null
    }
    return uniqueErrors
      .filter((e) => !!e?.message)
      .map((e) => e!.message)
      .join('\n')
  }, [children, errors])

  if (!content) {
    return null
  }

  return (
    <Text
      variant="m-12"
      accessibilityRole="alert"
      className={cn('mt-2 text-danger', className)}
    >
      {typeof content === 'string' ? content : String(content)}
    </Text>
  )
}
FieldError.displayName = 'FieldError'

// ----------------------------------------------------------------
// FieldSuccess
// ----------------------------------------------------------------
interface FieldSuccessProps {
  children?: React.ReactNode
  className?: string
}

const FieldSuccess = ({ children, className }: FieldSuccessProps) => {
  if (!children) {
    return null
  }

  return (
    <Text
      variant="m-12"
      accessibilityRole="alert"
      className={cn('mt-2 text-primary', className)}
    >
      {typeof children === 'string' ? children : null}
    </Text>
  )
}
FieldSuccess.displayName = 'FieldSuccess'

export { Field, FieldDescription, FieldError, FieldLabel, FieldSuccess }
