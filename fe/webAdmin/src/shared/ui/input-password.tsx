/**
 * 비밀번호 전용 Input (표시/숨김 토글, Caps Lock 경고)
 * - inputVariants 공유, clearable/ref/error/size 등 Input과 동일한 props
 */
import { type VariantProps } from 'class-variance-authority'
import { X } from 'lucide-react'
import { useCallback, useImperativeHandle, useRef, useState } from 'react'
import * as React from 'react'

import { cn } from '@/shared/lib/utils'

import { CapsLockWarning } from './caps-lock-warning'
import { inputFieldVariants, inputWrapperVariants } from './styles/input.variants'
export interface InputPasswordProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size' | 'type'>,
    VariantProps<typeof inputWrapperVariants> {
  clearable?: boolean
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  showCapsLockWarning?: boolean
}

const InputPassword = React.memo(
  React.forwardRef<HTMLInputElement, InputPasswordProps>(
    (
      {
        className,
        error,
        readOnly,
        value,
        onChange,
        disabled,
        size = 'default',
        autoComplete = 'current-password',
        clearable,
        startIcon,
        endIcon,
        showCapsLockWarning = true,
        onFocus,
        onBlur,
        ...props
      },
      ref
    ) => {
      const [showPassword, setShowPassword] = useState(false)
      const [isFocused, setIsFocused] = useState(false)
      const internalRef = useRef<HTMLInputElement>(null)

      useImperativeHandle(ref, () => internalRef.current as HTMLInputElement)

      const inputType = showPassword ? 'text' : 'password'
      const hasError = error ?? (props['aria-invalid'] === true || props['aria-invalid'] === 'true')
      const hasValue = String(value ?? '').length > 0
      const shouldShowClearable = (clearable ?? true) && !readOnly
      const reserveClearSlot = hasValue && !disabled && shouldShowClearable
      const clearButtonVisible = reserveClearSlot && isFocused
      const showPasswordToggle = !readOnly && !disabled
      const hasMultipleButtons = reserveClearSlot && showPasswordToggle
      const hasStartIcon = !!startIcon
      const hasEndIcon = !!endIcon
      const hasRightButtons = reserveClearSlot || showPasswordToggle || hasEndIcon

      const handleFocus = (e: React.FocusEvent<HTMLInputElement>) => {
        setIsFocused(true)
        onFocus?.(e)
      }

      const handleBlur = (e: React.FocusEvent<HTMLInputElement>) => {
        setIsFocused(false)
        onBlur?.(e)
      }

      const handleClear = useCallback(() => {
        const input = internalRef.current
        if (input && onChange) {
          const nativeInputValueSetter = Object.getOwnPropertyDescriptor(
            window.HTMLInputElement.prototype,
            'value'
          )?.set
          if (nativeInputValueSetter) {
            nativeInputValueSetter.call(input, '')
            input.dispatchEvent(new Event('input', { bubbles: true }))
          }
          onChange({ target: input, currentTarget: input } as React.ChangeEvent<HTMLInputElement>)
          input.focus()
        }
      }, [onChange])

      return (
        <div className="grow">
          <div className={inputWrapperVariants({ error: hasError, size })}>
            <input
                type={inputType}
                className={cn(
                  inputFieldVariants({ size }),
                  readOnly && [
                    'bg-muted cursor-default',
                    size === 'sm' ? 'px-4 py-2.5' : 'px-6 py-3.5',
                  ],
                  hasMultipleButtons && (size === 'sm' ? 'pr-16' : 'pr-20'),
                  !hasMultipleButtons && (reserveClearSlot || showPasswordToggle) && (size === 'sm' ? 'pr-10' : 'pr-14'),
                  hasStartIcon && (size === 'sm' ? 'pl-10' : 'pl-13'),
                  hasRightButtons && (size === 'sm' ? 'pr-18' : 'pr-23'),
                  !hasRightButtons && (reserveClearSlot || showPasswordToggle) && (size === 'sm' ? 'pr-10' : 'pr-14'),
                  !hasError &&
                    hasStartIcon &&
                    (size === 'sm'
                      ? 'group-focus-within/input-wrap:!pl-[39px]'
                      : 'group-focus-within/input-wrap:!pl-[51px]'),
                  !hasError &&
                    hasRightButtons &&
                    (size === 'sm'
                      ? 'group-focus-within/input-wrap:!pr-[71px]'
                      : 'group-focus-within/input-wrap:!pr-[91px]'),
                  !hasError &&
                    !hasRightButtons &&
                    hasMultipleButtons &&
                    (size === 'sm'
                      ? 'group-focus-within/input-wrap:!pr-[63px]'
                      : 'group-focus-within/input-wrap:!pr-[79px]'),
                  !hasError &&
                    !hasRightButtons &&
                    !hasMultipleButtons &&
                    (reserveClearSlot || showPasswordToggle) &&
                    (size === 'sm'
                      ? 'group-focus-within/input-wrap:!pr-[39px]'
                      : 'group-focus-within/input-wrap:!pr-[55px]'),
                  className
                )}
                ref={internalRef}
              readOnly={readOnly}
              disabled={disabled}
              tabIndex={readOnly ? -1 : undefined}
              value={value}
              onChange={onChange}
              autoComplete={autoComplete}
              onFocus={handleFocus}
              onBlur={handleBlur}
              {...props}
            />
            {(showPasswordToggle || reserveClearSlot || hasEndIcon) && (
              <div
                className={cn(
                  'absolute top-1/2 -translate-y-1/2 flex items-center gap-2',
                  size === 'sm' ? 'right-4' : 'right-6',
                  !hasError &&
                    (size === 'sm'
                      ? 'group-focus-within/input-wrap:!right-[15px]'
                      : 'group-focus-within/input-wrap:!right-[23px]')
                )}
              >
                {showPasswordToggle && (
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="flex items-center justify-center text-muted-foreground hover:text-foreground transition-colors"
                    aria-label={showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                    tabIndex={-1}
                  >
                    <img
                      src={
                        !showPassword
                          ? '/images/common/icon_input_eye_off.svg'
                          : '/images/common/icon_input_eye.svg'
                      }
                      alt={!showPassword ? '비밀번호 숨기기' : '비밀번호 보기'}
                      className="w-[24px] h-[24px]"
                      width="24"
                      height="24"
                    />
                  </button>
                )}
                {reserveClearSlot && (
                  <button
                    type="button"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={handleClear}
                    className={cn(
                      'flex items-center justify-center w-[24px] h-[24px] rounded-full bg-point-gray hover:bg-point-gray/80 transition-colors',
                      !clearButtonVisible && 'invisible pointer-events-none'
                    )}
                    aria-label="입력 지우기"
                    aria-hidden={!clearButtonVisible ? true : undefined}
                    tabIndex={-1}
                  >
                    <X className="w-4 h-4 text-white" />
                  </button>
                )}
                {hasEndIcon && <div className="flex items-center justify-center">{endIcon}</div>}
              </div>
            )}
            {hasStartIcon && (
              <div
                className={cn(
                  'absolute top-1/2 -translate-y-1/2 flex items-center',
                  size === 'sm' ? 'left-4' : 'left-6'
                )}
              >
                {startIcon}
              </div>
            )}
          </div>
          {showCapsLockWarning && <CapsLockWarning isFocused={isFocused} />}
        </div>
      )
    }
  )
)
InputPassword.displayName = 'InputPassword'

export { InputPassword }
