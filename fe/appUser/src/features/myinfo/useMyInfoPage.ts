import { useRouter } from 'expo-router'

import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAlertStore } from '@/shared/stores/alertStore'
import { useToastStore } from '@/shared/stores/toastStore'

import { useLogout } from './useLogout'
import { useMyInfo } from './useUserProfile'

/**
 * 내 정보 페이지 상태 관리 hook
 *
 * NOTE: getMyPendingEventList API 제거로 pendingEventCount는 항상 0.
 * 대기 행사 목록 조회 방법 확정 후 재연결 필요.
 */
export const useMyInfoPage = () => {
  const router = useRouter()
  const showConfirm = useAlertStore((s) => s.showConfirm)
  const { data: myInfo, isLoading } = useMyInfo()
  const { logout } = useLogout()
  const pendingEventCount = 0

  const handleProfileClick = () => {
    router.push(toHref('/(app)/myinfo/profile'))
  }

  const handleOrgChangeClick = () => {
    router.push(toHref('/(app)/myinfo/org-change'))
  }

  const handlePendingEventsClick = () => {
    router.push(toHref('/(app)/myinfo/pending-events'))
  }

  const handleLogoutClick = async () => {
    const confirmed = await showConfirm({
      title: '로그아웃 하시겠습니까?',
      confirmText: '예',
      cancelText: '아니요',
    })

    if (confirmed) {
      await logout()
      useToastStore.getState().success(MSG.auth.loggedOut)
      // 레이아웃 가드가 자동으로 /(auth)/login 으로 리다이렉트
    }
  }

  return {
    myInfo,
    isLoading,
    pendingEventCount,
    handleProfileClick,
    handleOrgChangeClick,
    handlePendingEventsClick,
    handleLogoutClick,
  }
}
