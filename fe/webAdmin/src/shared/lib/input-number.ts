/**
 * 숫자 입력 공통 로직 (InputNumber / InputTel)
 * - 순수 함수만 export (의존성·재사용·단일책임)
 * - shared/ui는 styles·컴포넌트만 두므로 shared/lib에 위치
 */

export type NumberInputType = 'default' | 'money' | 'tel'

export interface NumberInputConfig {
  allowDecimal: boolean
  allowNegative: boolean
  allowHyphen: boolean
  formatCurrency: boolean
  groupSize: number
}

const MAX_TEL_DIGITS = 11

export const getTypeConfig = (type: NumberInputType): NumberInputConfig => {
  switch (type) {
    case 'default':
      return {
        allowDecimal: true,
        allowNegative: true,
        allowHyphen: false,
        formatCurrency: false,
        groupSize: 3,
      }
    case 'money':
      return {
        allowDecimal: true,
        allowNegative: true,
        allowHyphen: false,
        formatCurrency: true,
        groupSize: 3,
      }
    case 'tel':
      return {
        allowDecimal: false,
        allowNegative: false,
        allowHyphen: false,
        formatCurrency: false,
        groupSize: 3,
      }
    default:
      return getTypeConfig('default')
  }
}

export const shouldBlockTelInput = (prevValue: string, nextValue: string): boolean => {
  const prevDigits = prevValue.replace(/-/g, '')
  const nextDigits = nextValue.replace(/-/g, '')
  if (nextDigits.length > MAX_TEL_DIGITS) return true
  if (nextDigits.length >= MAX_TEL_DIGITS && nextDigits === prevDigits) return true
  return false
}

export const normalizeNumberInput = (
  inputValue: string,
  allowDecimal: boolean,
  allowNegative: boolean,
  allowHyphen: boolean
): string => {
  if (inputValue === '') return ''

  const allowedChars = allowHyphen
    ? '[^0-9\\-]'
    : allowDecimal
      ? allowNegative
        ? '[^0-9.\\-]'
        : '[^0-9.]'
      : allowNegative
        ? '[^0-9\\-]'
        : '[^0-9]'
  let filtered = inputValue.replace(new RegExp(allowedChars, 'g'), '')

  if (!allowNegative) {
    if (allowHyphen) {
      filtered = filtered.replace(/^-/, '')
    } else {
      filtered = filtered.replace(/-/g, '')
    }
  } else {
    filtered = filtered.replace(/(?!^)-/g, '')
  }

  if (!allowDecimal) {
    filtered = filtered.replace(/\./g, '')
  } else {
    const [integerPart, ...decimalParts] = filtered.split('.')
    if (decimalParts.length > 0) {
      filtered = `${integerPart}.${decimalParts.join('').replace(/\./g, '')}`
    }
  }

  if (allowHyphen) {
    filtered = filtered.replace(/-+/g, '-')
  }

  if (filtered === '-.' || filtered === '.') return ''
  return filtered
}

export const formatCurrency = (value: string, groupSize: number): string => {
  if (value === '' || value === '-' || value === '.') return value
  const isNegative = value.startsWith('-')
  const absValue = isNegative ? value.slice(1) : value
  const [integerPart, decimalPart] = absValue.split('.')
  const formattedInteger = integerPart.replace(
    new RegExp(`\\B(?=(\\d{${groupSize}})+(?!\\d))`, 'g'),
    ','
  )
  const formatted =
    decimalPart !== undefined ? `${formattedInteger}.${decimalPart}` : formattedInteger
  return isNegative ? `-${formatted}` : formatted
}

export const parseCurrency = (formatted: string): string => {
  return formatted.replace(/,/g, '')
}

/** money 타입: 앞자리 0 제거 (010 -> 10, 0.xxx 유지) */
export const stripMoneyLeadingZeros = (normalized: string): string => {
  if (normalized === '' || normalized === '-' || normalized === '.') return normalized
  const isNegative = normalized.startsWith('-')
  const raw = isNegative ? normalized.slice(1) : normalized
  if (raw.length > 1 && raw.startsWith('0') && raw[1] !== '.') {
    const cleaned = raw.replace(/^0+/, '') || '0'
    return isNegative ? `-${cleaned}` : cleaned
  }
  return normalized
}

export interface CorrectValueOnBlurOptions {
  type: NumberInputType
  allowHyphen: boolean
  allowDecimal: boolean
  min?: number
  max?: number
}

/** blur 시 보정된 값 반환 (tel이면 하이픈 정리, number면 소수·min/max 보정) */
export const correctValueOnBlur = (
  internalValue: string,
  options: CorrectValueOnBlurOptions
): string => {
  const { type, allowHyphen, allowDecimal, min, max } = options
  let corrected = internalValue

  if (type === 'tel') {
    if (allowHyphen && corrected.endsWith('-')) {
      corrected = corrected.replace(/-+$/, '')
    }
    return corrected
  }

  if (allowHyphen && corrected.endsWith('-')) {
    corrected = corrected.replace(/-+$/, '')
  }

  if (corrected === '' || corrected === '-') return corrected

  if (allowDecimal) {
    if (corrected.startsWith('-.')) {
      corrected = corrected.replace('-.', '-0.')
    } else if (corrected.startsWith('.')) {
      corrected = '0' + corrected
    }
  }

  corrected = corrected.replace(/\.$/, '')
  if (allowDecimal && corrected.includes('.')) {
    const [intPart, decPart] = corrected.split('.')
    const trimmedDec = decPart.replace(/0+$/, '')
    corrected = trimmedDec === '' ? intPart : `${intPart}.${trimmedDec}`
  }
  if (corrected !== '' && corrected !== '-') {
    const isNeg = corrected.startsWith('-')
    const rest = isNeg ? corrected.slice(1) : corrected
    const [intPart, decPart] = rest.split('.')
    const trimmedInt = intPart.replace(/^0+/, '') || '0'
    corrected = decPart !== undefined ? `${trimmedInt}.${decPart}` : trimmedInt
    if (isNeg) corrected = '-' + corrected
  }

  const numValue = parseFloat(corrected)
  if (isNaN(numValue)) return corrected
  if (min !== undefined && numValue < min) return String(min)
  if (max !== undefined && numValue > max) return String(max)
  return corrected
}
