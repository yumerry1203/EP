import { updateOrgnzName } from '@repo/api/orgnz'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useCallback } from 'react'

import { GROUP_DETAIL_QUERY_KEY } from '@/entities/company/group/useGroupDetail'
import { invalidateGroupQueries } from '@/features/company/group/queryKeys'

type UpdateGroupParams = { orgnzNo: number; orgnzName: string }

/**
 * 조직명 수정 뮤테이션
 * 성공 시 상세·그룹 목록·구성원 목록 무효화 → 상세·그리드·구성원 화면 갱신
 */
export const useUpdateGroup = () => {
  const queryClient = useQueryClient()
  
  const mutation = useMutation({
    mutationFn: (params: UpdateGroupParams) => updateOrgnzName(params),
    onSuccess: (_data, variables) => {
      void Promise.all([
        queryClient.invalidateQueries({
          queryKey: [...GROUP_DETAIL_QUERY_KEY, variables.orgnzNo],
        }),
        invalidateGroupQueries(queryClient),
      ])
    },
  })
  const { mutateAsync } = mutation

  const handleSave = useCallback(
    async (params: UpdateGroupParams) => {
      await mutateAsync(params)
    },
    [mutateAsync]
  )

  return { ...mutation, handleSave }
}
