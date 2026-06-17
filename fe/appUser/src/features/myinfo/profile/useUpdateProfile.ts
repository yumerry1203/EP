import { updateProfile } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { USER_CONTEXT_QUERY_KEY } from '@/entities/user/queryOptions'
import { MYINFO_DETAIL_QUERY_KEY } from '@/features/myinfo/queryKeys'
import { haptic } from '@/shared/lib/haptic'

import type { ProfileEditForm } from '../types'

/**
 * 프로필 수정 뮤테이션
 * api: POST /app/v1/mypage/updateProfile
 * - 이름·성별만 변경 가능 (이메일·휴대전화 변경 불가)
 */
export const useUpdateProfile = () => {
  const queryClient = useQueryClient()

  return useMutation({
    // 멱등(PUT 식 값 덮어쓰기) — NETWORK/5xx 시 시스템 에러 오버레이에서 재시도 허용
    meta: { retryOnNetworkError: true },
    mutationFn: async (data: Partial<ProfileEditForm>) => {
      await updateProfile({
        userName: data.name,
        gender: data.gender === 'male' ? 'M' : data.gender === 'female' ? 'F' : undefined,
      })
    },
    onSuccess: () => {
      haptic.success()
      queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: MYINFO_DETAIL_QUERY_KEY })
    },
  })
}
