import { useCallback, useEffect, useRef,useState } from 'react'

import { formatSeconds } from '@/shared/lib/format'

/**
 * 인증번호 타이머 Hook
 *
 * - 인증번호 만료 타이머는 만료 시각(ref) 기준으로 매 초 남은 시간을 계산해,
 *   탭이 백그라운드였다가 돌아와도 5분 경과 시 0이 되고 UI가 사라짐.
 *
 * @param initialResendSeconds 재전송 타이머 초기값 (기본: 60초 = 1분)
 * @param initialExpireSeconds 인증번호 만료 타이머 초기값 (기본: 300초 = 5분)
 * @returns 타이머 상태 및 제어 함수
 *
 * @example
 * ```tsx
 * const {
 *   resendTimer,
 *   authCodeTimer,
 *   formatTimer,
 *   startResendTimer,
 *   startAuthCodeTimer,
 *   resetTimers,
 *   resetAuthCodeTimerOnly,
 * } = useAuthTimer()
 *
 * // 재전송 타이머 시작 (1분)
 * startResendTimer()
 *
 * // 인증번호 만료 타이머 시작 (5분)
 * startAuthCodeTimer(300)
 *
 * // 인증 완료 시: 인증번호 타이머만 끄고 재전송 1분 대기는 유지
 * resetAuthCodeTimerOnly()
 *
 * // 타이머 표시 (0이면 숨김)
 * {authCodeTimer > 0 && <span>{formatTimer(authCodeTimer)}</span>}
 * ```
 */
export const useAuthTimer = (
  initialResendSeconds: number = 60,
  initialExpireSeconds: number = 300
) => {
  const [resendTimer, setResendTimer] = useState(0) // 재전송 타이머 (초)
  const [authCodeTimer, setAuthCodeTimer] = useState(0) // 인증번호 입력 타이머 (초)
  const resendEndTimeRef = useRef<number | null>(null) // 재전송 만료 시각(ms)
  const authCodeEndTimeRef = useRef<number | null>(null) // 만료 시각(ms), 0이 되면 UI 숨김용

  // 재전송 타이머: 만료 시각 기준으로 매 초 남은 시간 계산 → 탭 백그라운드여도 정확
  useEffect(() => {
    if (resendTimer <= 0) return
    const interval = setInterval(() => {
      const endTime = resendEndTimeRef.current
      if (endTime == null) return
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setResendTimer(remaining)
      if (remaining === 0) resendEndTimeRef.current = null
    }, 1000)
    return () => clearInterval(interval)
  }, [resendTimer])

  // 인증번호 만료 타이머: 매 초 만료 시각 기준으로 남은 시간 계산 → 탭 백그라운드여도 5분 지나면 0으로 사라짐
  useEffect(() => {
    if (authCodeTimer <= 0) return
    const interval = setInterval(() => {
      const endTime = authCodeEndTimeRef.current
      if (endTime == null) return
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      setAuthCodeTimer(remaining)
      if (remaining === 0) authCodeEndTimeRef.current = null
    }, 1000)
    return () => clearInterval(interval)
  }, [authCodeTimer])

  /** 타이머 포맷팅 (MM:SS) - shared/lib/format.formatSeconds 위임 */
  const formatTimer = useCallback((seconds: number) => formatSeconds(seconds), [])

  /**
   * 재전송 타이머 시작
   * @param seconds 타이머 초기값 (기본: initialResendSeconds)
   */
  const startResendTimer = useCallback((seconds?: number) => {
    const sec = seconds ?? initialResendSeconds
    resendEndTimeRef.current = Date.now() + sec * 1000
    setResendTimer(sec)
  }, [initialResendSeconds])

  /**
   * 인증번호 만료 타이머 시작
   * @param seconds 타이머 초기값 (기본: initialExpireSeconds)
   */
  const startAuthCodeTimer = useCallback((seconds?: number) => {
    const sec = seconds ?? initialExpireSeconds
    authCodeEndTimeRef.current = Date.now() + sec * 1000
    setAuthCodeTimer(sec)
  }, [initialExpireSeconds])

  /**
   * 모든 타이머 리셋 (팝업 닫기·폼 리셋 시)
   */
  const resetTimers = useCallback(() => {
    resendEndTimeRef.current = null
    authCodeEndTimeRef.current = null
    setResendTimer(0)
    setAuthCodeTimer(0)
  }, [])

  /**
   * 인증번호 타이머만 리셋 (인증 완료 시, 재전송 1분 대기는 유지)
   */
  const resetAuthCodeTimerOnly = useCallback(() => {
    authCodeEndTimeRef.current = null
    setAuthCodeTimer(0)
  }, [])

  /**
   * 재전송 가능 여부
   */
  const canResend = resendTimer === 0

  /**
   * 인증번호 유효 여부 (타이머가 0이 아니면 유효)
   */
  const isAuthCodeValid = authCodeTimer > 0

  return {
    resendTimer,
    authCodeTimer,
    formatTimer,
    startResendTimer,
    startAuthCodeTimer,
    resetTimers,
    resetAuthCodeTimerOnly,
    canResend,
    isAuthCodeValid,
  }
}

