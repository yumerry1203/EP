import { logout } from '@repo/api/auth'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'

import { useAuthStore } from '@/entities/auth/store'
import { clearSignupCompleted } from '@/shared/lib/auth/storage'

/**
 * 로그아웃 Hook
 * FSD 원칙: features에서 비즈니스 로직 처리
 * COMPONENT-GUIDE: onError 콜백 대신 try/catch wrapper 패턴 사용
 */
export const useLogout = () => {
  const clearAuth = useAuthStore(state => state.clearAuth)
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  const handleLogoutComplete = () => {
    clearAuth()
    // 전체 쿼리 캐시 초기화 — 다음 사용자 로그인 시 이전 사용자 데이터 노출 방지
    // (조직 전환과 달리 로그아웃은 동일 clientNo 계정으로 재로그인 가능 → 키 격리 불가)
    queryClient.clear()
    // 회원가입 결과 페이지 플래그 제거 (동일 탭에서 재가입·다른 사용자 접근 시 올바른 가드 동작)
    clearSignupCompleted()
    navigate({ to: '/' })
  }

  /**
   * `logout()`을 **반드시** `.then`까지 기다려야 함.
   * `async () => { logout() }` 처럼 `await` 없이 두면 `mutateAsync`가 즉시 끝나고, `clearAuth`의
   * `abortAllPendingApiRequests()`가 **같은 탭**에서 `POST /session/logout` 을 끊어 서버/클라 모두 꼬일 수 있음.
   */
  const mutation = useMutation({
    mutationFn: () => logout(),
  })

  const mutate = async () => {
    try {
      await mutation.mutateAsync()
    } catch {
      // 로그아웃 API 실패 시에도 로컬 상태 초기화
    } finally {
      handleLogoutComplete()
    }
  }

  return { mutate, isPending: mutation.isPending }
}
