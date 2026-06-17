/**
 * 숫자 입력 공통 훅 (InputNumber / InputTel)
 * - 공통 로직만 사용, 동작은 기존 NumberInput과 동일
 * - shared/hooks에 위치 (ARCHITECTURE: shared/ui는 styles·컴포넌트만)
 */
import type * as React from 'react'
import { useCallback, useMemo, useRef, useState } from 'react'

import type { NumberInputType } from '@/shared/lib/input-number'
import {
  correctValueOnBlur,
  formatCurrency,
  getTypeConfig,
  normalizeNumberInput,
  parseCurrency,
  shouldBlockTelInput,
  stripMoneyLeadingZeros,
} from '@/shared/lib/input-number'
export interface UseNumberInputConfig {
  type: NumberInputType
  value: string
  onChange: (value: string) => void
  allowDecimal?: boolean
  allowNegative?: boolean
  allowHyphen?: boolean
  formatCurrency?: boolean
  groupSize?: number
  min?: number
  max?: number
  onFocus?: (e: React.FocusEvent<HTMLInputElement>) => void
  onBlur?: (e: React.FocusEvent<HTMLInputElement>) => void
}

export const useNumberInput = (config: UseNumberInputConfig) => {
  const {
    type,
    value,
    onChange,
    allowDecimal: allowDecimalProp,
    allowNegative: allowNegativeProp,
    allowHyphen: allowHyphenProp,
    formatCurrency: formatCurrencyProp,
    groupSize: groupSizeProp,
    min,
    max,
    onFocus,
    onBlur,
  } = config

  const inputRef = useRef<HTMLInputElement>(null)
  const internalValue = value ?? ''
  const [isFocused, setIsFocused] = useState(false)

  const typeConfig = useMemo(() => getTypeConfig(type), [type])

  const allowDecimal =
    type === 'money' ? true : type === 'tel' ? false : (allowDecimalProp ?? typeConfig.allowDecimal)

  const allowNegative =
    type === 'money'
      ? true
      : type === 'tel'
        ? false
        : (allowNegativeProp ?? typeConfig.allowNegative)

  const allowHyphen = allowHyphenProp ?? typeConfig.allowHyphen ?? false

  const enableCurrencyFormat =
    type === 'money' ? true : (formatCurrencyProp ?? typeConfig.formatCurrency)

  const groupSize = groupSizeProp ?? typeConfig.groupSize

  const formattedValue = useMemo(() => {
    if (!enableCurrencyFormat) return internalValue
    if (internalValue === '' || internalValue === '-' || internalValue === '.') {
      return internalValue
    }
    return formatCurrency(internalValue, groupSize)
  }, [internalValue, enableCurrencyFormat, groupSize])

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const inputValue = e.target.value
      const unformatted = enableCurrencyFormat ? parseCurrency(inputValue) : inputValue
      let normalized = normalizeNumberInput(unformatted, allowDecimal, allowNegative, allowHyphen)
      if (type === 'money') {
        normalized = stripMoneyLeadingZeros(normalized)
      }
      if (type === 'tel' && shouldBlockTelInput(internalValue, normalized)) {
        return
      }
      onChange(normalized)
    },
    [type, onChange, allowDecimal, allowNegative, allowHyphen, enableCurrencyFormat, internalValue]
  )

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
      const corrected = correctValueOnBlur(internalValue, {
        type,
        allowHyphen,
        allowDecimal,
        min,
        max,
      })
      if (corrected !== internalValue) {
        onChange(corrected)
      }
    },
    [type, internalValue, onChange, min, max, onBlur, allowHyphen, allowDecimal]
  )

  const displayValue = enableCurrencyFormat
    ? isFocused
      ? internalValue
      : formattedValue
    : internalValue

  const pattern = useMemo(() => {
    if (enableCurrencyFormat) {
      return allowDecimal
        ? allowNegative
          ? '[0-9.,-]*'
          : '[0-9.,]*'
        : allowNegative
          ? '[0-9,-]*'
          : '[0-9,]*'
    }
    if (allowHyphen) {
      return allowNegative ? '[0-9\\-]*' : '[0-9\\-]*'
    }
    return allowDecimal
      ? allowNegative
        ? '[0-9.-]*'
        : '[0-9.]*'
      : allowNegative
        ? '[0-9-]*'
        : '[0-9]*'
  }, [enableCurrencyFormat, allowDecimal, allowNegative, allowHyphen])

  const inputMode = useMemo((): 'tel' | 'decimal' | 'numeric' => {
    if (type === 'tel') return 'tel'
    if (allowDecimal) return 'decimal'
    return 'numeric'
  }, [type, allowDecimal])

  return {
    inputRef,
    displayValue,
    handleChange,
    handleBlur,
    handleFocus,
    pattern,
    inputMode,
  }
}
