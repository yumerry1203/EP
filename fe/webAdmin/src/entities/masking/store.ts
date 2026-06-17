/**
 * PII 마스킹 해제 세션 스토어
 *
 * persist + localStorage: F5·다탭·신규 탭 모두 세션 유지.
 * 다탭 동기화: MaskingSessionProvider StorageEvent 리스너가 변경을 수신 후
 * withMaskingPersistWriteSuppressed 로 setState → Zustand persist 재기록 억제(ping-pong 방지).
 * 패턴 참조: entities/auth/store.ts + shared/lib/auth/storage.ts
 */
import { create } from 'zustand'
import type { StateStorage } from 'zustand/middleware'
import { createJSONStorage, persist } from 'zustand/middleware'

import { formatDate } from '@/shared/lib/format'
import { createPersistWriteSuppressor } from '@/shared/lib/persistWriteSuppressor'

export const MASKING_SESSION_STORAGE_KEY = 'masking-session'

const maskingPersistSuppressor = createPersistWriteSuppressor()

/**
 * fn 실행 중 Zustand persist의 localStorage setItem/removeItem을 억제한다.
 * StorageEvent 수신 측이 setState 할 때 사용 — 이미 localStorage에 올바른 값이 있으므로 재기록 불필요.
 * 내부적으로 shared/lib/persistWriteSuppressor 팩토리를 사용한다.
 */
export const withMaskingPersistWriteSuppressed = <T>(fn: () => T): T =>
  maskingPersistSuppressor.run(fn)

const maskingPersistStorage: StateStorage = {
  getItem: (name) => localStorage.getItem(name),
  setItem: (name, value) => {
    if (maskingPersistSuppressor.shouldSkip(name)) return
    localStorage.setItem(name, value)
  },
  removeItem: (name) => {
    if (maskingPersistSuppressor.shouldSkip(name)) return
    localStorage.removeItem(name)
  },
}

interface MaskingSessionState {
  /** 마스킹 해제 활성 여부 */
  enabled: boolean
  /** 해제 승인 시각 (ISO 8601) */
  grantedAt: string | null
  /** 해제 만료 시각 (ISO 8601) */
  expiresAt: string | null
  /** TTL (초) */
  ttlSeconds: number | null
}

interface MaskingSessionActions {
  /** grant 성공 시 세션 활성화 */
  grant: (params: { grantedAt: string; expiresAt: string; ttlSeconds: number }) => void
  /** revoke 또는 만료 시 세션 비활성화 */
  revoke: () => void
  /** 만료 여부 확인 */
  isExpired: () => boolean
}

type MaskingSessionStore = MaskingSessionState & MaskingSessionActions

/** 서버 compact datetime(YYYYMMDDHHmmss)을 ISO 8601 문자열로 정규화 */
const toISODatetime = (value: string): string =>
  formatDate.format(value, "yyyy-MM-dd'T'HH:mm:ss")

export const useMaskingSessionStore = create<MaskingSessionStore>()(
  persist(
    (set, get) => ({
      enabled: false,
      grantedAt: null,
      expiresAt: null,
      ttlSeconds: null,

      grant: (params) => {
        set({
          enabled: true,
          grantedAt: toISODatetime(params.grantedAt),
          expiresAt: toISODatetime(params.expiresAt),
          ttlSeconds: params.ttlSeconds,
        })
      },

      revoke: () => {
        set({
          enabled: false,
          grantedAt: null,
          expiresAt: null,
          ttlSeconds: null,
        })
      },

      isExpired: () => {
        const { expiresAt } = get()
        if (!expiresAt) return true
        return new Date(expiresAt) <= new Date()
      },
    }),
    {
      name: MASKING_SESSION_STORAGE_KEY,
      storage: createJSONStorage(() => maskingPersistStorage),
      partialize: (state) => ({
        enabled: state.enabled,
        grantedAt: state.grantedAt,
        expiresAt: state.expiresAt,
        ttlSeconds: state.ttlSeconds,
      }),
    }
  )
)
