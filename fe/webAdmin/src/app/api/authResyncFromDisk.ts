import type { UserContextUser } from '@repo/api/auth'
import type { TermsReagreeItem } from '@repo/api/terms'

import { useAuthStore } from '@/entities/auth/store'
import type { CurrentClient } from '@/entities/auth/types'
import {
  getRefreshTokenFromAuthPersist,
  parseAuthPersistSliceFromRaw,
  readAuthPersistSnapshotRaw,
} from '@/shared/lib/auth/storage'

/**
 * 다 탭: 다른 탭이 `setAuth`로 persist(새 RT) 를 먼저 썼는데, 이 탭은 아직 refresh 실패 직전 RT만 메모리에 둔 경우.
 * `clearAuthStorageOnly` 를 돌리면 그 새 세션까지 지우므로, **디스크 RT ≠ 메모리 RT**이면 Zustand를 persist 기준으로 맞춘다.
 * (동일 `user.id`일 때만 — 다른 계정 persist는 끌어오지 않음)
 */
export const resyncAuthFromLocalPersistIfDiskHasNewerRt = (): boolean => {
  const memRt = useAuthStore.getState().refreshToken
  const diskRt = getRefreshTokenFromAuthPersist()
  if (diskRt == null || diskRt.length === 0) return false
  if (memRt != null && diskRt === memRt) return false

  const raw = readAuthPersistSnapshotRaw()
  if (raw == null) return false
  const slice = parseAuthPersistSliceFromRaw(raw)
  if (slice == null || !slice.isAuthenticated || !slice.refreshToken) return false

  const su = slice.user as UserContextUser | null
  if (su == null) return false
  const mu = useAuthStore.getState().user
  if (mu != null && mu.userNo !== su.userNo) return false

  useAuthStore.setState((s) => ({
    user: su,
    refreshToken: slice.refreshToken,
    isAuthenticated: true,
    currentClient: slice.currentClient as CurrentClient | null,
    rememberMe: slice.rememberMe,
    pendingReagreeTermsList: slice.pendingReagreeTermsList as TermsReagreeItem[] | null,
    authEpoch: s.authEpoch + 1,
  }))
  return true
}
