/**
 * 일반 숫자 입력 (소수·음수 옵션)
 * - useNumberInput + Input, type=default
 */
import { useImperativeHandle } from 'react'
import * as React from 'react'

import { useNumberInput } from '@/shared/hooks/useNumberInput'

import { Input, type InputProps } from './input'
export interface InputNumberProps
  extends Omit<InputProps, 'type' | 'onChange' | 'value'> {
  value?: string
  onChange: (value: string) => void
  allowDecimal?: boolean
  allowNegative?: boolean
  min?: number
  max?: number
}

const InputNumber = React.memo(
  React.forwardRef<HTMLInputElement, InputNumberProps>(
    (
      {
        value,
        onChange,
        allowDecimal,
        allowNegative,
        min,
        max,
        onFocus,
        onBlur,
        ...props
      },
      ref
    ) => {
      const {
        inputRef,
        displayValue,
        handleChange,
        handleBlur,
        handleFocus,
        pattern,
        inputMode,
      } = useNumberInput({
        type: 'default',
        value: value ?? '',
        onChange,
        allowDecimal,
        allowNegative,
        min,
        max,
        onFocus,
        onBlur,
      })

      useImperativeHandle(ref, () => inputRef.current as HTMLInputElement)

      return (
        <Input
          {...props}
          ref={inputRef}
          type="text"
          inputMode={inputMode}
          pattern={pattern}
          value={displayValue}
          onChange={handleChange}
          onFocus={handleFocus}
          onBlur={handleBlur}
        />
      )
    }
  )
)
InputNumber.displayName = 'InputNumber'

export { InputNumber }
