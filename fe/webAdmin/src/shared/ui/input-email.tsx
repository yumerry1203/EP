/**
 * 이메일 전용 Input (일관성용, type="email" 고정)
 * - 검증은 폼 레이어(Zod 등)에서 처리
 */
import * as React from 'react'

import { Input, type InputProps } from './input'
export type InputEmailProps = Omit<InputProps, 'type'>

const InputEmail = React.memo(
  React.forwardRef<HTMLInputElement, InputEmailProps>(
    (props, ref) => <Input ref={ref} type="email" {...props} />
  )
)
InputEmail.displayName = 'InputEmail'

export { InputEmail }
