import {
  downloadExcelEventUnsignedParticipantList,
  type EventUnsignedParticipantSearchRequestV1,
} from '@repo/api/event-participant'

import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

export const useDownloadUnsignedParticipantExcel = () => {
  return useExcelDownload<Omit<EventUnsignedParticipantSearchRequestV1, 'pageNum' | 'pageSize'>>({
    mutationFn: (params) => downloadExcelEventUnsignedParticipantList(params),
    buildFilename: () => '미가입자목록.xlsx',
  })
}
