import { useRouter } from 'expo-router'
import { useCallback } from 'react'

import { toHref } from '@/shared/lib/router'

import { useOrgListForWithdrawal } from './useOrgList'

/**
 * 조직 탈퇴 신청 페이지 상태 관리 hook
 */
export const useOrgWithdrawalPage = () => {
  const router = useRouter()
  const { data: organizations = [], isLoading } = useOrgListForWithdrawal()

  const handleWithdrawalClick = useCallback((organizationId: string) => {
    router.push(toHref(`/(app)/myinfo/settings/withdrawal/confirm?organizationId=${organizationId}`))
  }, [router])

  return {
    organizations,
    isLoading,
    handleWithdrawalClick,
  }
}
