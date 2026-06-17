import { insertLeaveRequest } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { USER_CONTEXT_QUERY_KEY } from '@/entities/user/queryOptions'
import {
  MYINFO_DETAIL_QUERY_KEY,
  MYINFO_ORG_SELECTION_QUERY_KEY,
} from '@/features/myinfo/queryKeys'
import { haptic } from '@/shared/lib/haptic'

/**
 * 조직 탈퇴 신청 뮤테이션
 * POST /app/v1/mypage/insertLeaveRequest
 */
export const useWithdrawal = () => {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: async (organizationId: string) => {
      await insertLeaveRequest(Number(organizationId))
    },
    onSuccess: () => {
      haptic.success()
      queryClient.invalidateQueries({ queryKey: MYINFO_ORG_SELECTION_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
      queryClient.invalidateQueries({ queryKey: MYINFO_DETAIL_QUERY_KEY })
    },
  })
}
