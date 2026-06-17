import { downloadExcelEventParticipantInviteTemplate } from '@repo/api/event-participant'
import { useCallback } from 'react'

import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

export const useParticipantInviteTemplate = (eventCode: string) => {
  const { mutate, isPending } = useExcelDownload({
    mutationFn: () => downloadExcelEventParticipantInviteTemplate(eventCode),
    buildFilename: () => '참가자_일괄초대_양식.xlsx',
  })

  const handleDownloadTemplate = useCallback(() => { mutate(undefined) }, [mutate])

  return {
    handleDownloadTemplate,
    isDownloadingTemplate: isPending,
  }
}
