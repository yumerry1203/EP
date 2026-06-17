/**
 * PII 마스킹 세션 수명 관리 Provider
 *
 * 1. hydration 체크: persist 복원 후 expiresAt 검사 → 만료됐으면 즉시 revoke
 * 2. TTL 타이머: 만료 시 revokeMaskUnlock 시도 → 로컬 revoke + 활성 쿼리 invalidate(refetch)
 * 3. visibilitychange: 탭 복귀 시 만료 감지
 * 4. 로그아웃 감지: isAuthenticated false → 마스킹 세션 정리
 * 5. 크로스탭 동기화: localStorage StorageEvent → 다른 탭의 grant/revoke 를 이 탭에 반영
 *    - grant: withMaskingPersistWriteSuppressed(setState) + invalidateQueries
 *    - revoke: withMaskingPersistWriteSuppressed(revoke()) + invalidateQueries
 *    ping-pong 방지: 수신 측 setState 가 localStorage 에 재기록하지 않도록 suppress 플래그 사용
 *
 * 패턴 참조: app/providers/CommonCodeProvider.tsx, app/providers/AuthInit.tsx
 */
import { revokeMaskUnlock } from '@repo/api/pii-mask-unlock'
import type { ReactNode } from 'react'
import { useEffect, useRef } from 'react'

import { useAuthStore } from '@/entities/auth/store'
import {
  MASKING_SESSION_STORAGE_KEY,
  useMaskingSessionStore,
  withMaskingPersistWriteSuppressed,
} from '@/entities/masking/store'
import { queryClient } from '@/shared/config/query-client'

interface MaskingSessionProviderProps {
  children: ReactNode
}

export const MaskingSessionProvider = ({ children }: MaskingSessionProviderProps) => {
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  const enabled = useMaskingSessionStore((s) => s.enabled)
  const expiresAt = useMaskingSessionStore((s) => s.expiresAt)
  const revoke = useMaskingSessionStore((s) => s.revoke)
  const isExpired = useMaskingSessionStore((s) => s.isExpired)
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

  // ref 패턴: effect 재실행 없이 항상 최신 클로저를 참조
  const handleExpiryRef = useRef<() => void>(() => {})
  handleExpiryRef.current = () => {
    void (async () => {
      try {
        await revokeMaskUnlock()
      } catch {
        // TTL 만료 후 서버 Redis는 이미 소멸했을 수 있음 — 회수 API는 감사/멱등 정리용
      }
      revoke()
      await queryClient.invalidateQueries({ refetchType: 'active' })
    })()
  }

  // TTL 타이머 관리
  useEffect(() => {
    if (timerRef.current) {
      clearTimeout(timerRef.current)
      timerRef.current = null
    }

    if (!enabled || !expiresAt) return

    const remaining = new Date(expiresAt).getTime() - Date.now()
    if (remaining <= 0) {
      handleExpiryRef.current()
      return
    }

    timerRef.current = setTimeout(() => {
      timerRef.current = null
      handleExpiryRef.current()
    }, remaining)

    return () => {
      if (timerRef.current) {
        clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [enabled, expiresAt])

  // visibilitychange: 탭 복귀 시 만료 감지
  useEffect(() => {
    const handleVisibility = () => {
      if (document.visibilityState === 'visible' && enabled && isExpired()) {
        handleExpiryRef.current()
      }
    }
    document.addEventListener('visibilitychange', handleVisibility)
    return () => document.removeEventListener('visibilitychange', handleVisibility)
  }, [enabled, isExpired])

  // 로그아웃 감지: 마스킹 세션 정리
  // 로그아웃 시 AT가 이미 소거되어 revokeMaskUnlock() API 호출 불가 — 로컬만 즉시 정리, 서버 세션은 TTL 만료 시 자동 정리됨
  useEffect(() => {
    if (!isAuthenticated && enabled) {
      revoke()
    }
  }, [isAuthenticated, enabled, revoke])

  // 같은 탭 회사 전환 감지: clientNo 변경 시 마스킹 세션 revoke
  // features/auth 가 entities/masking store 를 직접 mutate 하는 크로스 도메인 패턴을 app 레이어로 이관
  useEffect(() => {
    let prevClientNo = useAuthStore.getState().currentClient?.clientNo ?? null
    return useAuthStore.subscribe((state) => {
      const nextClientNo = state.currentClient?.clientNo ?? null
      if (prevClientNo !== nextClientNo) {
        prevClientNo = nextClientNo
        useMaskingSessionStore.getState().revoke()
      }
    })
  }, [])

  /**
   * 크로스탭 동기화: 다른 탭의 grant/revoke 를 이 탭에 반영한다.
   *
   * grant 수신: expiresAt·enabled 를 갱신 → TTL 타이머 effect 가 자동으로 남은 시간 재계산
   * revoke 수신: 로컬 revoke()
   * withMaskingPersistWriteSuppressed: 이 탭에서 setState 할 때 Zustand persist 가
   *   localStorage 에 다시 setItem 하지 않도록 억제 → 원본 탭으로 StorageEvent 재전파(ping-pong) 방지
   * invalidateQueries: grant/revoke 변경이 데이터 조회에 즉시 반영되도록
   */
  useEffect(() => {
    type PersistedSlice = {
      enabled?: boolean
      grantedAt?: string | null
      expiresAt?: string | null
      ttlSeconds?: number | null
    }

    const onStorage = (e: StorageEvent) => {
      if (e.key !== MASKING_SESSION_STORAGE_KEY || e.storageArea !== localStorage) return

      const parsed: PersistedSlice | null =
        e.newValue != null
          ? ((JSON.parse(e.newValue) as { state?: PersistedSlice } | null)?.state ?? null)
          : null

      const current = useMaskingSessionStore.getState()

      if (parsed?.enabled) {
        withMaskingPersistWriteSuppressed(() => {
          useMaskingSessionStore.setState({
            enabled: true,
            grantedAt: parsed.grantedAt ?? null,
            expiresAt: parsed.expiresAt ?? null,
            ttlSeconds: parsed.ttlSeconds ?? null,
          })
        })
        void queryClient.invalidateQueries({ refetchType: 'active' })
      } else if (!parsed?.enabled && current.enabled) {
        withMaskingPersistWriteSuppressed(() => {
          useMaskingSessionStore.getState().revoke()
        })
        void queryClient.invalidateQueries({ refetchType: 'active' })
      }
    }

    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  return <>{children}</>
}
MaskingSessionProvider.displayName = 'MaskingSessionProvider'
