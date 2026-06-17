import { downloadExcelEventRoomTemplate } from '@repo/api/event-room'
import { useCallback } from 'react'

import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

// downloadExcelEventRoomTemplate — Blob 저장 + 실패 시 alert (UI는 핸들러만 호출)
export const useDownloadEventRoomTemplate = () => {
  const { mutate, isPending } = useExcelDownload({
    mutationFn: () => downloadExcelEventRoomTemplate(),
    buildFilename: () => '객실등록_양식.xlsx',
  })

  const handleDownloadTemplate = useCallback(() => { mutate(undefined) }, [mutate])

  return { handleDownloadTemplate, isDownloadingTemplate: isPending }
}
