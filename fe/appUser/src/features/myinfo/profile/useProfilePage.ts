import { useRouter } from 'expo-router'

import { toHref } from '@/shared/lib/router'

import { useUserProfile } from '../useUserProfile'

/**
 * 프로필 조회 페이지 상태 관리 hook
 */
export const useProfilePage = () => {
  const router = useRouter()
  const { data: profileInfo, isLoading } = useUserProfile()

  const handleEditClick = () => {
    router.push(toHref('/(app)/myinfo/profile/edit'))
  }

  const handlePasswordChangeClick = () => {
    router.push(toHref('/(app)/myinfo/profile/password-change'))
  }

  return {
    profileInfo,
    isLoading,
    handleEditClick,
    handlePasswordChangeClick,
  }
}
