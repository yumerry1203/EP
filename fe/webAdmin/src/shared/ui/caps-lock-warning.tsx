import * as React from 'react'

import { useCapsLock } from '@/shared/hooks/useCapsLock'
import { cn } from '@/shared/lib/utils'

/**
 * Caps Lock 경고 메시지 컴포넌트
 * 입력 필드 하단에 Caps Lock 경고를 표시합니다.
 * 
 * @param isFocused 필드 포커스 여부 (포커스가 있을 때만 표시, 기본값: true)
 * @param className 추가 클래스명
 * 
 * @example
 * ```tsx
 * const [isFocused, setIsFocused] = useState(false)
 * 
 * <Input
 *   onFocus={() => setIsFocused(true)}
 *   onBlur={() => setIsFocused(false)}
 * />
 * <CapsLockWarning isFocused={isFocused} />
 * ```
 */
export const CapsLockWarning = React.forwardRef<
  HTMLParagraphElement,
  React.HTMLAttributes<HTMLParagraphElement> & {
    isFocused?: boolean
  }
>(({ className, isFocused = true, ...props }, ref) => {
  const isCapsLockOn = useCapsLock()

  if (!isFocused || !isCapsLockOn) {
    return null
  }

  return (
    <p
      ref={ref}
      role="alert"
      className={cn("mt-2 text-body-4 text-danger", className)}
      {...props}
    >
      Caps Lock이 켜져있습니다.
    </p>
  )
})
CapsLockWarning.displayName = "CapsLockWarning"

