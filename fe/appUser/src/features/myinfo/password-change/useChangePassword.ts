import { updateChangePassword } from '@repo/api/mypage'
import { useMutation } from '@tanstack/react-query'

import { authStorage } from '@/core/storage'
import { haptic } from '@/shared/lib/haptic'
import { useAuthStore } from '@/shared/stores/authStore'
import { useCheckinModalStore } from '@/shared/stores/checkinModalStore'
/**
 * 비밀번호 변경 뮤테이션
 * api: POST /app/v1/mypage/updateChangePassword
 * - 변경 완료 후 기존 세션 무효화 → 로그아웃 처리
 */
export const useChangePassword = () => {
  const reset = useAuthStore((s) => s.reset)

  return useMutation({
    mutationFn: async (payload: {
      currentPassword: string
      newPassword: string
      confirmPassword: string
    }) => {
      await updateChangePassword(payload)
    },
    onSuccess: async () => {
      haptic.success()
      // 비밀번호 변경 후 서버 세션 무효화 → 클라이언트도 로그아웃
      await authStorage.clearAll()
      useCheckinModalStore.getState().closeCheckin()
      reset()
    },
  })
}
