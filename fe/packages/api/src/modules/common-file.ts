import { apiPostBlob } from '../http/api-client'

/**
 * POST .../common/file/downloadExcelUploadFailList — 업로드 실패 내역 Excel (failListKey, TTL)
 * @param failListKey - 업로드 실패 목록 키
 * @returns 실패 내역 Excel Blob
 */
export const downloadExcelUploadFailList = (failListKey: string): Promise<Blob> =>
  apiPostBlob('/common/file/downloadExcelUploadFailList', { failListKey })
