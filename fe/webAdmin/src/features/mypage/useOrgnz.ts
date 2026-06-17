import { insertLeaveRequest } from '@repo/api/mypage'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { ME_QUERY_KEY } from '@/entities/auth/useGetMe'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

type RequestLeaveParams = { clientNo: number }

/**
 * 조직 탈퇴 신청 Hook
 * - 성공 시 getUserContext 캐시 무효화 → 목록 자동 갱신
 * COMPONENT-GUIDE: 에러·성공 메시지는 model 훅에서 처리
 */
export const useRequestOrgnzLeave = () => {
  const queryClient = useQueryClient()
  const { alert } = useAlert()
  const mutation = useMutation({
    mutationFn: (data: RequestLeaveParams) => insertLeaveRequest(data.clientNo),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ME_QUERY_KEY })
    },
  })
  const { mutateAsync } = mutation

  const requestLeave = useCallback(
    async (params: RequestLeaveParams) => {
      await mutateAsync(params)
      await alert.success(MSG.org.withdrawalRequestedGuide, MSG.org.withdrawalRequested)
    },
    [mutateAsync, alert]
  )

  /**
   * 조직 탈퇴 신청 전체 플로우 (confirm → API 호출)
   * COMPONENT-GUIDE: alert.confirm 등 비즈니스 로직은 model 훅에서 담당
   */
  const handleLeaveOrganization = useCallback(
    async (params: { orgName: string; clientNo: number }) => {
      const ok = await alert.confirm({
        title: MSG.org.withdrawConfirmTitle(params.orgName),
        description: MSG.org.withdrawConfirmDescription,
        confirmText: MSG.common.yes,
        cancelText: MSG.common.no,
      })
      if (ok) void requestLeave({ clientNo: params.clientNo })
    },
    [alert, requestLeave]
  )

  return { ...mutation, requestLeave, handleLeaveOrganization }
}
