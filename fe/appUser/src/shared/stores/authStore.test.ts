import { useAuthStore } from './authStore'

const getStore = () => useAuthStore.getState()

beforeEach(() => {
  useAuthStore.setState({
    isAuthenticated: false,
    isLoading: true,
  })
})

describe('authStore', () => {
  describe('initial state', () => {
    it('isAuthenticated가 false', () => {
      expect(getStore().isAuthenticated).toBe(false)
    })

    it('isLoading이 true (앱 진입 시 토큰 확인 전)', () => {
      expect(getStore().isLoading).toBe(true)
    })
  })

  describe('setAuthenticated', () => {
    it('true로 설정', () => {
      getStore().setAuthenticated(true)
      expect(getStore().isAuthenticated).toBe(true)
    })

    it('false로 설정', () => {
      getStore().setAuthenticated(true)
      getStore().setAuthenticated(false)
      expect(getStore().isAuthenticated).toBe(false)
    })
  })

  describe('setLoading', () => {
    it('false로 설정', () => {
      getStore().setLoading(false)
      expect(getStore().isLoading).toBe(false)
    })

    it('true로 설정', () => {
      getStore().setLoading(false)
      getStore().setLoading(true)
      expect(getStore().isLoading).toBe(true)
    })
  })

  describe('reset', () => {
    it('isAuthenticated=false, isLoading=false로 리셋 (로그아웃 시 로딩 표시 방지)', () => {
      getStore().setAuthenticated(true)
      getStore().setLoading(true)

      getStore().reset()

      expect(getStore().isAuthenticated).toBe(false)
      expect(getStore().isLoading).toBe(false)
    })
  })
})
