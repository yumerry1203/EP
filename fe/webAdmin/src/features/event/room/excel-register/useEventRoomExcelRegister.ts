import { uploadExcelEventRoom } from '@repo/api/event-room'
import { useMutation, useQueryClient } from '@tanstack/react-query'

import { invalidateRoomAssignmentDomainQueries } from '@/features/event/room/queryKeys'

export const useEventRoomExcelRegister = (_eventCode: string | null) => {
  const queryClient = useQueryClient()

  const mutation = useMutation({
    mutationFn: async ({
      file,
      eventRoomStayNo,
      applyToAllStays,
    }: {
      file: File
      eventRoomStayNo: number
      applyToAllStays: boolean
    }) => {
      const uploadResult = await uploadExcelEventRoom(file, {
        eventRoomStayNo,
        ...(applyToAllStays ? { applyToAllStays: 'Y' } : {}),
      })
      return { uploadResult, applyToAllStays }
    },
    onSuccess: async () => {
      await invalidateRoomAssignmentDomainQueries(queryClient)
    },
  })

  return {
    registerExcel: mutation.mutateAsync,
    isPending: mutation.isPending,
  }
}
