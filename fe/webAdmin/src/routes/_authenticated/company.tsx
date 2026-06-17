import { createFileRoute, Outlet } from '@tanstack/react-router'

import { permissionGuard } from '@/app/router/guards'
import { PERMISSIONS } from '@/shared/constants/permissions'

/**
 * 운영관리 레이아웃 가드
 * - COMPANY_READ 권한 없으면 /error/403 리다이렉트
 * - 운영파트너(P) · 일반(U): ROLE_PERMISSIONS에 COMPANY_READ 없음 → 차단
 * - 관리자(A) 이상: COMPANY_READ 포함 → 통과
 */
export const Route = createFileRoute('/_authenticated/company')({
  beforeLoad: () => {
    permissionGuard([PERMISSIONS.COMPANY_READ])
  },
  component: () => <Outlet />,
})
