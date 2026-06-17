import type { EventRoomExcelUploadResponseV1 } from '@repo/api/event-room'

import type { BulkUploadResultSummary } from '@/shared/types/bulkUploadResult'

/** `uploadExcelEventRoom` UploadPayloadResponse → BulkUploadResultPopup 표시용 */
export const mapRoomExcelUploadResult = (
  res: EventRoomExcelUploadResponseV1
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
