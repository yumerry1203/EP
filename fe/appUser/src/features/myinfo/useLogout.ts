import { logout as logoutApi } from '@repo/api/auth'
import { useQueryClient } from '@tanstack/react-query'

import { authStorage } from '@/core/storage'
import { useAuthStore } from '@/shared/stores/authStore'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'

/**
 * 로그아웃 훅
 * 1) POST /session/logout 서버 토큰 무효화
 * 2) authStorage.clearAll() — 토큰·디바이스 식별자 정리
 * 3) queryClient.clear() — 이전 사용자/회사 컨텍스트의 TanStack Query 캐시 전부 폐기
 *    (재로그인 직후 다른 사용자/회사 데이터가 화면에 잠시 노출되는 문제 방지)
 * 4) authStore.reset()
 * 5) 레이아웃 가드가 자동으로 /(auth)/login 으로 리다이렉트
 * API 실패 시에도 로컬 상태·캐시는 반드시 초기화 (finally)
 */
export const useLogout = () => {
  const queryClient = useQueryClient()
  const reset = useAuthStore((s) => s.reset)

  const logout = async () => {
    try {
      await logoutApi()
    } catch {
      // 서버 로그아웃 실패해도 로컬 세션 강제 초기화
    } finally {
      await authStorage.clearAll()
      queryClient.clear()
      useCheckinModalStore.getState().closeCheckin()
      reset()
    }
  }

  return { logout }
}
