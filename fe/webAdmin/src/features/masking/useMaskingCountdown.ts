/**
 * 마스킹 세션 TTL 남은 시간(초) 카운트다운 wrapper hook
 *
 * widgets/header 등 masking 도메인 외부 소비처가 `entities/masking/store`를
 * 직접 import하지 않도록 features/masking 루트 공개 API로 제공한다.
 */
import { useEffect, useState } from 'react'

import { useMaskingSessionStore } from '@/entities/masking/store'

export const useMaskingCountdown = (): number => {
  const expiresAt = useMaskingSessionStore((s) => s.expiresAt)
  const enabled = useMaskingSessionStore((s) => s.enabled)
  const [remaining, setRemaining] = useState(0)

  useEffect(() => {
    if (!enabled || !expiresAt) {
      setRemaining(0)
      return
    }

    const calc = () =>
      Math.max(
        0,
        Math.floor((new Date(expiresAt).getTime() - Date.now()) / 1000),
      )
    setRemaining(calc())

    const interval = setInterval(() => {
      setRemaining(calc())
    }, 1000)

    return () => clearInterval(interval)
  }, [enabled, expiresAt])

  return remaining
}
