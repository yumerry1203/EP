/**
 * `resyncAuthFromLocalPersistIfDiskHasNewerRt` — 다 탭 공용 persist 가 메모리보다 앞섰을 때 병합
 */
import { useAuthStore } from '@/entities/auth/store'
import { AUTH_STORAGE_KEY } from '@/shared/lib/auth/storage'

import { resyncAuthFromLocalPersistIfDiskHasNewerRt } from './authResyncFromDisk'
const makePersistJson = (overrides: {
  refreshToken: string
  userNo: number
  userName?: string
}) =>
  JSON.stringify({
    state: {
      refreshToken: overrides.refreshToken,
      isAuthenticated: true,
      user: {
        userNo: overrides.userNo,
        userClientNo: 1,
        userCode: 'USER_001',
        email: 'a@b.com',
        userName: overrides.userName ?? '테스트',
        userRole: 'A',
      },
      currentClient: { clientNo: 1, clientName: 'Co' },
      rememberMe: true,
      pendingReagreeTermsList: null,
    },
    version: 0,
  })

describe('resyncAuthFromLocalPersistIfDiskHasNewerRt', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    useAuthStore.getState().clearAuth()
    useAuthStore.setState({
      authReady: true,
    })
  })

  it('디스크 RT가 메모리 RT와 다르면 true이고 스토어를 persist 기준으로 맞춘다', () => {
    useAuthStore.getState().setAuth(
      {
        userNo: 1,
        userClientNo: 1,
        userCode: 'USER_001',
        email: 'a@b.com',
        userName: '옛',
        userRole: 'A',
      },
      'at',
      'rt-stale',
      { clientNo: 1, clientName: 'Co' },
      true
    )
    // 다른 탭이 persist 만 갱신한 것으로 가정(메모리는 아직 rt-stale)
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      makePersistJson({ refreshToken: 'rt-from-other-tab', userNo: 1 })
    )
    const beforeEpoch = useAuthStore.getState().authEpoch

    expect(resyncAuthFromLocalPersistIfDiskHasNewerRt()).toBe(true)
    expect(useAuthStore.getState().refreshToken).toBe('rt-from-other-tab')
    expect(useAuthStore.getState().user?.userName).toBe('테스트')
    expect(useAuthStore.getState().authEpoch).toBe(beforeEpoch + 1)
  })

  it('RT가 같으면 false이고 스토어를 바꾸지 않는다', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      makePersistJson({ refreshToken: 'rt-same', userNo: 1 })
    )
    useAuthStore.getState().setAuth(
      {
        userNo: 1,
        userClientNo: 1,
        userCode: 'USER_001',
        email: 'a@b.com',
        userName: 'A',
        userRole: 'A',
      },
      'at',
      'rt-same',
      { clientNo: 1, clientName: 'Co' },
      true
    )
    const snapshot = { ...useAuthStore.getState() }

    expect(resyncAuthFromLocalPersistIfDiskHasNewerRt()).toBe(false)
    expect(useAuthStore.getState().authEpoch).toBe(snapshot.authEpoch)
  })

  it('디스크 userNo가 다르면 false(다른 계정 persist 끌어오지 않음)', () => {
    localStorage.setItem(
      AUTH_STORAGE_KEY,
      makePersistJson({ refreshToken: 'rt-b', userNo: 2 })
    )
    useAuthStore.getState().setAuth(
      {
        userNo: 1,
        userClientNo: 1,
        userCode: 'USER_001',
        email: 'a@b.com',
        userName: 'A',
        userRole: 'A',
      },
      'at',
      'rt-a',
      { clientNo: 1, clientName: 'Co' },
      true
    )

    expect(resyncAuthFromLocalPersistIfDiskHasNewerRt()).toBe(false)
    expect(useAuthStore.getState().refreshToken).toBe('rt-a')
  })
})
