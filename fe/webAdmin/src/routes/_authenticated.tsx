import { createFileRoute } from '@tanstack/react-router'

import { authenticatedLayoutGuard } from '@/app/router/guards'
import { useAuthStore } from '@/entities/auth/store'
import { useGetMe } from '@/entities/auth/useGetMe'
import { AdminLayout } from '@/widgets/layout/AdminLayout'

/**
 * 인증 필요 레이아웃
 * - 미인증 → / (로그인)
 * - 조직 미선택 → /auth/select-client
 *
 * F5 새로고침 시 getUserContext 재조회:
 * - isAuthenticated && authReady 확정 후 활성화 (AT 없으면 인터셉터가 refresh 후 재시도)
 * - useGetMe 자체 staleTime: 0 + refetchOnMount: 'always' — 페이지 진입 시 항상 백그라운드 refetch
 *   (2026-06부터 전역 기본도 동일 — useGetMe 명시 설정은 전역 변경과 무관한 보장용)
 */
const AuthenticatedRoute = () => {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated)
  const authReady = useAuthStore((s) => s.authReady)
  useGetMe({ enabled: isAuthenticated && authReady })

  return <AdminLayout />
}
AuthenticatedRoute.displayName = "AuthenticatedRoute"

export const Route = createFileRoute('/_authenticated')({
  beforeLoad: () => {
    authenticatedLayoutGuard()
  },
  component: AuthenticatedRoute,
})
