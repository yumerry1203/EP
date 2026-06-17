import { create } from 'zustand'

interface AuthState {
  isAuthenticated: boolean
  isLoading: boolean
  setAuthenticated: (value: boolean) => void
  setLoading: (value: boolean) => void
  reset: () => void
}

export const useAuthStore = create<AuthState>((set) => ({
  isAuthenticated: false,
  isLoading: true,
  setAuthenticated: (value) => set({ isAuthenticated: value }),
  setLoading: (value) => set({ isLoading: value }),
  reset: () => set({ isAuthenticated: false, isLoading: false }),
}))

// 셀렉터 - 필요한 상태만 구독해서 불필요한 리렌더링 방지
export const useIsAuthenticated = () => useAuthStore((s) => s.isAuthenticated)
export const useIsAuthLoading = () => useAuthStore((s) => s.isLoading)
