import { copyEventRoom } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'

/**
 * 다른 숙박일의 객실 정보를 현재 숙박일로 복사한다.
 * mutation + invalidation + 에러 알림을 캡슐화.
 */
export const useCopyEventRoom = (onSuccess?: () => void) => {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: copyEventRoom,
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
      onSuccess?.()
    },
  })

  return {
    mutateAsync: mutation.mutateAsync,
    isPending: mutation.isPending,
  }
}
