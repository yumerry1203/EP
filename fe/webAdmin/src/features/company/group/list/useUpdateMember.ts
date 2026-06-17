import type { UpdateUserRequest } from '@repo/api/member'
import { updateUser } from '@repo/api/member'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { invalidateGroupQueries } from '@/features/company/group/queryKeys'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

export const useUpdateMember = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const mutation = useMutation({ mutationFn: updateUser })
  const { mutateAsync } = mutation

  const handleUpdateMember = useCallback(
    async (data: UpdateUserRequest, onSuccess?: () => void) => {
      try {
        await mutateAsync(data)
        void invalidateGroupQueries(queryClient)
        await alert.success(MSG.group.memberUpdated)
        onSuccess?.()
      } catch {
        // 실패 시 성공 분기(onSuccess=팝업 닫기)를 건너뛰어 팝업 유지.
        // 에러 alert 는 MutationCache.onError 전역 핸들러가 처리.
      }
    },
    [mutateAsync, alert, queryClient]
  )

  return { handleUpdateMember, isPending: mutation.isPending }
}
