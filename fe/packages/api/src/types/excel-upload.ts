/**
 * 엑셀 멀티파트 업로드 공통 스키마 — OpenAPI `components/schemas`
 *
 * 다음 POST 응답이 모두 `#/components/schemas/UploadPayloadResponse` 를 참조한다:
 * - user/file/uploadBulkInvite
 * - orgnz/file/uploadOrgnzExcel
 * - event/schedule/participant/file/uploadExcelEventScheduleParticipant
 * - event/room/uploadExcelEventRoom
 * - event/participant/file/uploadExcel*
 * - event/option-schedule/target/file/uploadExcel
 *
 * `failRowList` 항목은 `#/components/schemas/UploadFailRow`.
 * (스펙상 `required` 미지정 → 필드는 모두 optional 취급 가능하나, 성공 응답에서 카운트 필드는 일반적으로 채워진다.)
 */

export interface UploadFailRow {
  sheetName?: string
  rowNumber?: number
  columnName?: string
  inputValue?: string
  failReason?: string
  errorCode?: number
}

export interface UploadPayloadResponse {
  success: boolean
  totalCount: number
  successCount: number
  failCount: number
  failRowList?: UploadFailRow[]
  redisKey?: string
  /** ISO-8601 date-time */
  failListExpireAt?: string
}
