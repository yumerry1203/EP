import { useEffect,useState } from 'react'

/**
 * Caps Lock 상태 감지 Hook
 * 화면 전체에서 Caps Lock 키 상태를 전역적으로 감지합니다.
 * 
 * @returns Caps Lock이 켜져있는지 여부
 * 
 * @note
 * - 이 Hook은 전역적으로 Caps Lock 상태를 감지합니다.
 * - 실제 사용은 주로 `Input` 컴포넌트에서 `type="password"`일 때 자동으로 처리됩니다.
 * - `Input` 컴포넌트는 내부적으로 `CapsLockWarning` 컴포넌트를 사용하여 경고를 표시합니다.
 * 
 * @example
 * ```tsx
 * // 직접 사용 (일반적으로는 Input 컴포넌트가 자동으로 처리)
 * const isCapsLockOn = useCapsLock()
 * 
 * {isCapsLockOn && (
 *   <p>Caps Lock이 켜져있습니다.</p>
 * )}
 * 
 * // Input 컴포넌트 사용 (권장)
 * <Input type="password" />  // 자동으로 Caps Lock 경고 표시
 * ```
 */
export const useCapsLock = (): boolean => {
  const [isCapsLockOn, setIsCapsLockOn] = useState(false)

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.getModifierState) {
        setIsCapsLockOn(e.getModifierState('CapsLock'))
      }
    }

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.getModifierState) {
        setIsCapsLockOn(e.getModifierState('CapsLock'))
      }
    }

    // 화면 전체에서 키보드 이벤트 감지
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)

    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
    }
  }, [])

  return isCapsLockOn
}

