import { type VariantProps } from "class-variance-authority"
import { X } from "lucide-react"
import { useCallback, useImperativeHandle, useRef, useState } from "react"
import * as React from "react"

import { cn } from "@/shared/lib/utils"

import { inputFieldVariants, inputWrapperVariants } from "./styles/input.variants"
export interface InputProps
  extends Omit<React.InputHTMLAttributes<HTMLInputElement>, 'size'>,
    VariantProps<typeof inputWrapperVariants> {
  clearable?: boolean
  /** 오른쪽에 타이머 등 다른 요소가 있을 때 clear 버튼을 왼쪽으로 밀 때 사용 (예: "right-64") */
  clearButtonWrapperClassName?: string
  startIcon?: React.ReactNode
  endIcon?: React.ReactNode
  /**
   * 포커스가 캘린더 등으로 옮겨져도 shell 테두리를 “활성(그라데이션)”으로 유지 (DatePicker 등)
   */
  shellActive?: boolean
  /** border 래퍼에만 추가 클래스 - focus시 움직임 방지하기 위해 width 값 지정 */
  wrapperClassName?: string
}

const Input = React.memo(
  React.forwardRef<HTMLInputElement, InputProps>(
    ({ className, type, error, readOnly, value, onChange, disabled, size, clearable = true, clearButtonWrapperClassName, startIcon, endIcon, shellActive = false, wrapperClassName, onFocus, onBlur, ...props }, ref) => {
    const internalRef = useRef<HTMLInputElement>(null)
    const isControlled = value !== undefined
    const [uncontrolledValue, setUncontrolledValue] = useState('')
    const [isFocused, setIsFocused] = useState(false)

    useImperativeHandle(ref, () => internalRef.current as HTMLInputElement)

    const hasError = error ?? (props["aria-invalid"] === true || props["aria-invalid"] === "true")
    const hasValue =
      (isControlled ? String(value ?? "") : uncontrolledValue).trim().length > 0
    const shouldShowClearable = clearable && !readOnly
    /** 값이 있을 때 clear 슬롯·패딩 유지 — blur 시 DOM 제거로 Tab 포커스가 끊기는 것 방지 */
    const reserveClearSlot = hasValue && !disabled && shouldShowClearable
    const clearButtonVisible = reserveClearSlot && isFocused

    const handleFocus = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        setIsFocused(true)
        onFocus?.(e)
      },
      [onFocus]
    )

    const handleBlur = useCallback(
      (e: React.FocusEvent<HTMLInputElement>) => {
        setIsFocused(false)
        onBlur?.(e)
      },
      [onBlur]
    )
    const hasStartIcon = !!startIcon
    const hasEndIcon = !!endIcon
    const hasCustomClearPosition = Boolean(clearButtonWrapperClassName)

    const handleChange = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (!isControlled) setUncontrolledValue(e.target.value)
        onChange?.(e)
      },
      [onChange, isControlled]
    )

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
        if (!isControlled) setUncontrolledValue('')
        onChange({ target: input, currentTarget: input } as React.ChangeEvent<HTMLInputElement>)
        input.focus()
      }
    }, [onChange, isControlled])

    return (
      <div className="grow">
        <div
          className={cn(
            inputWrapperVariants({ error: hasError, size }),
            !hasError && shellActive && "!border-primary-gradient",
            wrapperClassName
          )}
        >
          <input
            type={type}
            className={cn(
              inputFieldVariants({ size }),
              readOnly && [
                "bg-muted cursor-default",
                size === "sm" ? "px-4 py-2.5" : "px-6 py-3.5",
              ],
              hasStartIcon && (size === "sm" ? "pl-10" : "pl-[52px]"),
              reserveClearSlot && !hasEndIcon && (size === "sm" ? "pr-10" : "pr-[70px]"),
              hasEndIcon && (size === "sm" ? "pr-[70px]" : "pr-[92px]"),
              !hasError &&
                hasStartIcon &&
                (size === "sm"
                  ? "group-focus-within/input-wrap:!pl-[39px]"
                  : "group-focus-within/input-wrap:!pl-[51px]"),
              !hasError &&
                reserveClearSlot &&
                !hasEndIcon &&
                !hasCustomClearPosition &&
                (size === "sm"
                  ? "group-focus-within/input-wrap:!pr-[39px]"
                  : "group-focus-within/input-wrap:!pr-[69px]"),
              !hasError &&
                hasEndIcon &&
                (size === "sm"
                  ? "group-focus-within/input-wrap:!pr-[69px]"
                  : "group-focus-within/input-wrap:!pr-[91px]"),
              className
            )}
            ref={internalRef}
            readOnly={readOnly}
            disabled={disabled}
            tabIndex={readOnly ? -1 : undefined}
            value={value}
            onChange={handleChange}
            onFocus={handleFocus}
            onBlur={handleBlur}
            {...props}
            // 에러 상태(error prop 또는 aria-invalid)를 DOM aria-invalid 로 통합 노출 — 스크린리더 invalid 인지 (F-2 a11y)
            aria-invalid={hasError || undefined}
          />
          {(reserveClearSlot || hasEndIcon) && (
            <div className={cn(
              "absolute top-1/2 -translate-y-1/2 flex items-center gap-2",
              size === "sm" ? "right-4" : "right-6",
              !hasError &&
                !hasCustomClearPosition &&
                (size === "sm"
                  ? "group-focus-within/input-wrap:!right-[15px]"
                  : "group-focus-within/input-wrap:!right-[23px]"),
              clearButtonWrapperClassName
            )}>
              {reserveClearSlot && (
                <button
                  type="button"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleClear}
                  className={cn(
                    "flex items-center justify-center w-[24px] h-[24px] rounded-full bg-point-gray hover:bg-point-gray/80 transition-colors",
                    !clearButtonVisible && "invisible pointer-events-none"
                  )}
                  aria-label="입력 지우기"
                  aria-hidden={!clearButtonVisible ? true : undefined}
                  tabIndex={-1}
                >
                  <X className="w-4 h-4 text-white" />
                </button>
              )}
              {hasEndIcon && (
                <div className="flex items-center justify-center">
                  {endIcon}
                </div>
              )}
            </div>
          )}
          {hasStartIcon && (
            <div className={cn(
              "absolute top-1/2 -translate-y-1/2 flex items-center",
              size === "sm" ? "left-4" : "left-6"
            )}>
              {startIcon}
            </div>
          )}
        </div>
      </div>
    )
  }
  )
)
Input.displayName = "Input"

export { Input }
