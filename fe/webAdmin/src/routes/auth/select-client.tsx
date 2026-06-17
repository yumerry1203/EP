import { createFileRoute, redirect } from '@tanstack/react-router'

import { getAuthStateSync } from '@/app/router/guards'
import { useAuthStore } from '@/entities/auth/store'
import { SelectClientContent } from '@/features/auth/login/ui/SelectClientContent'
import { getAccessToken } from '@/shared/lib/auth/storage'
import { AuthLayout } from '@/widgets/layout/AuthLayout'

/**
 * 회사 선택 화면 (2단계 로그인)
 * CLIENT_SELECT 응답 시 tempToken으로 접근. 회사 선택 후 getSelectClient 호출.
 */
const SelectClient = () => {
  return (
    <AuthLayout>
      <SelectClientContent />
    </AuthLayout>
  )
}

SelectClient.displayName = 'SelectClient'

export const Route = createFileRoute('/auth/select-client')({
  beforeLoad: () => {
    const { isAuthenticated, reagreeRequired } = getAuthStateSync()
    const { pendingClientList, currentClient } = useAuthStore.getState()

    /** 약관 재동의 게이트 — 동의 전엔 회사 선택 화면에서도 재동의 화면으로 되돌림 */
    if (isAuthenticated && reagreeRequired) {
      throw redirect({ to: '/auth/terms-reagree' })
    }

    /**
     * 이미 완전 인증(로그인 + 회사 선택 완료) 상태면 회사 선택 화면에 머무를 이유가 없음.
     * pendingClientList는 persist 대상 아님(null) → 빈 목록 표시 버그 방지.
     * 정상 화면으로 보낸다.
     */
    if (isAuthenticated && currentClient != null) {
      throw redirect({ to: '/event/list' })
    }

    /** Step 2(CLIENT_SELECT): tempToken만 있고 아직 setAuth 전 — isAuthenticated는 false */
    const hasClientSelectSession =
      Boolean(getAccessToken()) && Array.isArray(pendingClientList) && pendingClientList.length > 0
    if (!isAuthenticated && !hasClientSelectSession) {
      throw redirect({ to: '/', search: { redirect: '/auth/select-client' } })
    }
  },
  component: SelectClient,
})
