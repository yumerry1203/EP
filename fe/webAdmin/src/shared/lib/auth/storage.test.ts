/**
 * 인증 저장소 유틸 테스트
 */
import {
  AUTH_ACCESS_TOKEN_KEY,
  AUTH_SAVED_EMAIL_KEY,
  AUTH_STORAGE_KEY,
  authPersistWebStorage,
  clearAllAuthStorage,
  clearAuthForeignKick,
  getAccessToken,
  getPhysicalDiskUserId,
  getRefreshTokenFromAuthPersist,
  getSavedEmail,
  isDiskSessionAuthenticated,
  markThisTabKickedByForeignLogin,
  pickRefreshTokenForApi,
  setAccessToken,
  setSavedEmail,
  withPersistWriteSuppressed,
} from './storage'

describe('authStorage', () => {
  const makePersistJson = (state: Record<string, unknown>) =>
    JSON.stringify({ state, version: 0 })

  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    setAccessToken(null)
  })

  describe('getAccessToken / setAccessToken', () => {
    it('초기에는 null이다', () => {
      expect(getAccessToken()).toBe(null)
    })

    it('setAccessToken 후 getAccessToken이 해당 값을 반환한다', () => {
      setAccessToken('token-123')
      expect(getAccessToken()).toBe('token-123')
    })

    it('setAccessToken(null) 후 localStorage·getAccessToken 모두 null', () => {
      setAccessToken('token')
      setAccessToken(null)
      expect(localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)).toBe(null)
      expect(getAccessToken()).toBe(null)
    })

    it('setAccessToken(null, { skipLocalStorage: true })는 공용 키를 유지한다', () => {
      setAccessToken('keep-on-disk')
      setAccessToken(null, { skipLocalStorage: true })
      expect(localStorage.getItem(AUTH_ACCESS_TOKEN_KEY)).toBe('keep-on-disk')
    })

    it('markThisTabKickedByForeignLogin 후 AT가 메모리에 있어도 getAccessToken은 null(다 탭 권 탈)', () => {
      setAccessToken('stale-belongs-to-other-tab')
      markThisTabKickedByForeignLogin()
      expect(getAccessToken()).toBe(null)
    })

    it('clearAuthForeignKick 후에는 메모리 AT를 다시 읽는다(로그인 성공 직전 권탈 해제)', () => {
      setAccessToken('after-login-at')
      markThisTabKickedByForeignLogin()
      expect(getAccessToken()).toBe(null)
      clearAuthForeignKick()
      expect(getAccessToken()).toBe('after-login-at')
    })
  })

  describe('getSavedEmail / setSavedEmail', () => {
    it('초기에는 빈 문자열이다', () => {
      expect(getSavedEmail()).toBe('')
    })

    it('setSavedEmail 후 getSavedEmail이 해당 값을 반환한다', () => {
      setSavedEmail('user@test.com')
      expect(getSavedEmail()).toBe('user@test.com')
    })

    it('빈 문자열로 set하면 localStorage에서 제거된다', () => {
      setSavedEmail('user@test.com')
      setSavedEmail('')
      expect(getSavedEmail()).toBe('')
      expect(localStorage.getItem(AUTH_SAVED_EMAIL_KEY)).toBe(null)
    })
  })

  describe('clearAllAuthStorage', () => {
    it('호출 후 getAccessToken이 null이 된다', () => {
      setAccessToken('token')
      clearAllAuthStorage()
      expect(getAccessToken()).toBe(null)
    })
  })

  describe('getRefreshTokenFromAuthPersist', () => {
    it('auth-storage persist JSON에 refreshToken이 있으면 반환한다', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        JSON.stringify({
          state: { refreshToken: 'rt-from-disk', isAuthenticated: true },
          version: 0,
        })
      )
      expect(getRefreshTokenFromAuthPersist()).toBe('rt-from-disk')
    })

    it('키 없거나 깨진 JSON이면 null', () => {
      expect(getRefreshTokenFromAuthPersist()).toBe(null)
      localStorage.setItem(AUTH_STORAGE_KEY, '{')
      expect(getRefreshTokenFromAuthPersist()).toBe(null)
    })
  })

  describe('isDiskSessionAuthenticated', () => {
    it('localStorage에 persist가 없으면 false', () => {
      expect(isDiskSessionAuthenticated()).toBe(false)
    })

    it('isAuthenticated: false이면 false', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: false, refreshToken: 'rt' })
      )
      expect(isDiskSessionAuthenticated()).toBe(false)
    })

    it('refreshToken이 없으면 false', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: null })
      )
      expect(isDiskSessionAuthenticated()).toBe(false)
    })

    it('isAuthenticated: true + refreshToken 있으면 userId 미전달 시 true', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      expect(isDiskSessionAuthenticated()).toBe(true)
    })

    it('userId null 전달 시 userId 체크 없이 isAuthenticated·RT 기준만으로 true', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      expect(isDiskSessionAuthenticated(null)).toBe(true)
    })

    it('userId가 일치하면 true', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      expect(isDiskSessionAuthenticated(1)).toBe(true)
    })

    it('userId가 불일치하면 false', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      expect(isDiskSessionAuthenticated(2)).toBe(false)
    })

    it('JSON이 깨진 경우 false', () => {
      localStorage.setItem(AUTH_STORAGE_KEY, '{invalid')
      expect(isDiskSessionAuthenticated(1)).toBe(false)
    })

    it('markThisTabKickedByForeignLogin 후 false — 권탈 탭은 persist 읽기 차단', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      markThisTabKickedByForeignLogin()
      expect(isDiskSessionAuthenticated(1)).toBe(false)
      clearAuthForeignKick()
    })

    it('clearAuthForeignKick 후에는 다시 persist를 읽어 true', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ isAuthenticated: true, refreshToken: 'rt-123', user: { userNo: 1 } })
      )
      markThisTabKickedByForeignLogin()
      clearAuthForeignKick()
      expect(isDiskSessionAuthenticated(1)).toBe(true)
    })
  })

  describe('getPhysicalDiskUserId / pickRefreshTokenForApi', () => {
    it('getPhysicalDiskUserId는 persist JSON의 user.userNo를 반환한다', () => {
      localStorage.setItem(
        AUTH_STORAGE_KEY,
        makePersistJson({ user: { userNo: 99 }, refreshToken: 'rt-old', isAuthenticated: true })
      )
      expect(getPhysicalDiskUserId()).toBe(99)
    })

    it('디스크 userNo와 메모리 세션이 다르면 메모리 RT를 쓴다(권탈 후 재로그인 스태일 디스크)', () => {
      const memRt = 'rt-new-owner03'
      const diskRt = 'rt-stale-owner04'
      const picked = pickRefreshTokenForApi(
        {
          isAuthenticated: true,
          refreshToken: memRt,
          user: { userNo: 3 },
        },
        diskRt,
        4
      )
      expect(picked).toBe(memRt)
    })

    it('동일 userNo면 디스크 RT 우선(다탭 refresh 반영)', () => {
      const diskRt = 'rt-from-other-tab'
      const memRt = 'rt-stale-same-tab'
      const picked = pickRefreshTokenForApi(
        {
          isAuthenticated: true,
          refreshToken: memRt,
          user: { userNo: 1 },
        },
        diskRt,
        1
      )
      expect(picked).toBe(diskRt)
    })

    it('미인증이면 디스크 폴백', () => {
      expect(
        pickRefreshTokenForApi(
          { isAuthenticated: false, refreshToken: null, user: null },
          'rt-disk',
          1
        )
      ).toBe('rt-disk')
    })
  })

  describe('withPersistWriteSuppressed', () => {
    it('억제 중 authPersistWebStorage.setItem(AUTH_STORAGE_KEY)이 무시된다', () => {
      withPersistWriteSuppressed(() => {
        authPersistWebStorage.setItem(AUTH_STORAGE_KEY, '{"state":{},"version":0}')
      })
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
    })

    it('억제 외부에서는 authPersistWebStorage.setItem이 정상 동작한다', () => {
      const val = '{"state":{"isAuthenticated":true},"version":0}'
      authPersistWebStorage.setItem(AUTH_STORAGE_KEY, val)
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(val)
    })

    it('AUTH_STORAGE_KEY가 아닌 키는 억제 중에도 정상 기록된다', () => {
      withPersistWriteSuppressed(() => {
        authPersistWebStorage.setItem('other-key', 'value')
      })
      expect(localStorage.getItem('other-key')).toBe('value')
    })

    it('fn 에서 예외 발생 시에도 억제 플래그가 해제된다', () => {
      try {
        withPersistWriteSuppressed(() => {
          throw new Error('test')
        })
      } catch {
        // 무시
      }
      // 억제 해제 확인: setItem이 정상 동작
      const val = '{"state":{},"version":0}'
      authPersistWebStorage.setItem(AUTH_STORAGE_KEY, val)
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(val)
    })

    it('clearAllAuthStorage 후 persist write-back 시뮬레이션: 억제 중이면 키가 재생성되지 않는다', () => {
      // 초기 상태 설정
      localStorage.setItem(AUTH_STORAGE_KEY, '{"state":{"isAuthenticated":true},"version":0}')
      setAccessToken('at-123')

      withPersistWriteSuppressed(() => {
        clearAllAuthStorage()
        // Zustand persist가 set() 직후 setItem을 호출하는 것을 시뮬레이션
        authPersistWebStorage.setItem(
          AUTH_STORAGE_KEY,
          '{"state":{"isAuthenticated":false},"version":0}'
        )
      })

      // auth-storage 키가 재생성되지 않아야 함
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
      expect(getAccessToken()).toBe(null)
    })
  })

  describe('authPersistWebStorage', () => {
    it('getItem: localStorage 우선, 없으면 sessionStorage 폴백', () => {
      sessionStorage.setItem(AUTH_STORAGE_KEY, '{"state":{"from":"session"},"version":0}')
      expect(authPersistWebStorage.getItem(AUTH_STORAGE_KEY)).toBe(
        '{"state":{"from":"session"},"version":0}'
      )

      localStorage.setItem(AUTH_STORAGE_KEY, '{"state":{"from":"local"},"version":0}')
      expect(authPersistWebStorage.getItem(AUTH_STORAGE_KEY)).toBe(
        '{"state":{"from":"local"},"version":0}'
      )
    })

    it('setItem: localStorage에 쓰고 sessionStorage의 동일 키를 제거한다', () => {
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'old-session-value')
      authPersistWebStorage.setItem(AUTH_STORAGE_KEY, '{"state":{},"version":0}')
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe('{"state":{},"version":0}')
      expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
    })

    it('removeItem: localStorage와 sessionStorage 모두에서 제거한다', () => {
      localStorage.setItem(AUTH_STORAGE_KEY, 'val')
      sessionStorage.setItem(AUTH_STORAGE_KEY, 'val')
      authPersistWebStorage.removeItem(AUTH_STORAGE_KEY)
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
      expect(sessionStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
    })

    it('foreign-kick 상태에서 getItem은 null을 반환한다', () => {
      localStorage.setItem(AUTH_STORAGE_KEY, '{"state":{"isAuthenticated":true},"version":0}')
      markThisTabKickedByForeignLogin()
      expect(authPersistWebStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
      clearAuthForeignKick()
    })

    it('foreign-kick 상태에서 setItem은 무시된다', () => {
      markThisTabKickedByForeignLogin()
      authPersistWebStorage.setItem(AUTH_STORAGE_KEY, '{"state":{},"version":0}')
      expect(localStorage.getItem(AUTH_STORAGE_KEY)).toBe(null)
      clearAuthForeignKick()
    })
  })
})
