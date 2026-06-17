import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * 인증번호 타이머 훅 (ref 기반)
 * - 만료 시각(ref) 기준으로 매 초 남은 시간 계산 → sec가 deps에 없어 effect 재실행 최소화
 * - enabled가 true이고 initialSec > 0일 때만 카운트다운
 */
export const useAuthTimer = (enabled: boolean, initialSec: number) => {
  const [sec, setSec] = useState(0)
  const endTimeRef = useRef<number | null>(null)

  useEffect(() => {
    if (!enabled || initialSec <= 0) {
      endTimeRef.current = null
      setSec(0)
      return
    }

    endTimeRef.current = Date.now() + initialSec * 1000
    setSec(initialSec)

    const interval = setInterval(() => {
      const endTime = endTimeRef.current
      if (endTime == null) return
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setSec(remaining)
      if (remaining === 0) endTimeRef.current = null
    }, 1000)

    return () => clearInterval(interval)
  }, [enabled, initialSec])

  const reset = useCallback(() => {
    if (initialSec > 0 && enabled) {
      endTimeRef.current = Date.now() + initialSec * 1000
      setSec(initialSec)
    }
  }, [enabled, initialSec])

  const format = useCallback(() => {
    const m = Math.floor(sec / 60)
    const s = sec % 60
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  }, [sec])

  return { sec, reset, format }
}
