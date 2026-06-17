import type { EventScheduleParticipantExcelUploadResponseV1 } from '@repo/api/schedule'

import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

/** `uploadExcelEventScheduleParticipant` UploadPayloadResponse → BulkUploadResultPopup 표시용 */
export const mapScheduleParticipantExcelUploadResult = (
  res: EventScheduleParticipantExcelUploadResponseV1,
): BulkUploadResultSummary => ({
  successCount: res.successCount,
  failCount: res.failCount,
  rows: (res.failRowList ?? []).map((row) => ({
    sheetName: row.sheetName,
    rowNumber: row.rowNumber,
    columnName: row.columnName,
    inputValue: row.inputValue,
    failReason: row.failReason,
  })),
  failListKey: res.redisKey,
})
