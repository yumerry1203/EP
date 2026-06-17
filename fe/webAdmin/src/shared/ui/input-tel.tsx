/**
 * 전화번호 입력 (11자리 + 하이픈 제한)
 * - useNumberInput + Input, type=tel
 * - disabled 표시 시: 하이픈 포맷(`010-1234-5678`)으로 노출. 입력 모드에선 raw 유지(`useNumberInput`이 normalize)
 *   (mypage 휴대전화번호 입력필드와 동일한 표시 정책)
 */
import { useImperativeHandle } from 'react'
import * as React from 'react'

import { useNumberInput } from '@/shared/hooks/useNumberInput'
import { formatPhone } from '@/shared/lib/format'

import { Input, type InputProps } from './input'
export interface InputTelProps
  extends Omit<InputProps, 'type' | 'onChange' | 'value'> {
  value?: string
  onChange: (value: string) => void
}

const InputTel = React.memo(
  React.forwardRef<HTMLInputElement, InputTelProps>(
    ({ value, onChange, onFocus, onBlur, disabled, ...props }, ref) => {
      const {
        inputRef,
        displayValue,
        handleChange,
        handleBlur,
        handleFocus,
        pattern,
        inputMode,
      } = useNumberInput({
        type: 'tel',
        value: value ?? '',
        onChange,
        onFocus,
        onBlur,
      })

      useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

      const renderedValue = disabled ? formatPhone.format(displayValue) : displayValue
      const eventHandlers = disabled
        ? undefined
        : { onChange: handleChange, onFocus: handleFocus, onBlur: handleBlur }

      return (
        <Input
          {...props}
          ref={inputRef}
          type="text"
          inputMode={inputMode}
          pattern={pattern}
          value={renderedValue}
          disabled={disabled}
          {...eventHandlers}
        />
      )
    }
  )
)
InputTel.displayName = 'InputTel'

export { InputTel }
