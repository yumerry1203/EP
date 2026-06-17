/**
 * 엑셀 일괄 업로드 결과 공통 타입 (도메인 무관)
 *
 * 서버 `UploadPayloadResponse` 의 `failRowList` 항목을 그리드 표시용으로 일반화.
 * 구성원·참가자 일괄 초대 등 여러 도메인이 동일 결과 UI 를 공유.
 */

export interface BulkUploadFailRow {
  sheetName?: string
  rowNumber?: number
  columnName?: string
  inputValue?: string
  failReason?: string
}

export interface BulkUploadResultSummary {
  successCount: number
  failCount: number
  rows: BulkUploadFailRow[]
  /** 서버 응답 `UploadPayloadResponse.redisKey` — 실패 내역 다운로드 시 사용 (TTL 있음) */
  failListKey?: string
}
