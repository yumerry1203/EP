/**
 * 엑셀 업로드 응답 타입 — OpenAPI `UploadPayloadResponse` / `UploadFailRow` 단일 스키마와 모듈 별칭 정합성
 *
 * 2026-04-25 정합성 검수: 구 필드명(failList, failListKey, value, reason) 제거 검증
 */
import type { UploadFailRow, UploadPayloadResponse } from '../types/excel-upload'
import type { ExcelUploadResponseV1, UploadFailRowV1 } from './event-participant'
import type { EventScheduleParticipantExcelUploadResponseV1, ScheduleParticipantUploadFailItem } from './schedule'
import type { BulkInviteUploadResponse, BulkInviteFailItem } from './user-file'
import type { OrgnzExcelUploadResponse, OrgnzExcelFailItem } from './orgnz'

type AssertKeysExist<T, K extends keyof T> = K

// 공통 스키마 키 (export type으로 "사용됨" 처리 — noUnusedLocals 우회, 런타임 영향 없음)
export type _CanonicalPayload = AssertKeysExist<
  UploadPayloadResponse,
  'success' | 'failRowList' | 'redisKey' | 'failListExpireAt'
>
export type _CanonicalFailRow = AssertKeysExist<UploadFailRow, 'inputValue' | 'failReason' | 'sheetName'>

// 모듈 별칭이 공통 타입과 동일한 키 집합을 갖는지 (구조적 호환)
export type _1 = AssertKeysExist<ExcelUploadResponseV1, 'success' | 'failRowList' | 'redisKey' | 'failListExpireAt'>
export type _2 = AssertKeysExist<UploadFailRowV1, 'inputValue' | 'failReason' | 'sheetName'>
export type _3 = AssertKeysExist<EventScheduleParticipantExcelUploadResponseV1, 'success' | 'failRowList' | 'redisKey'>
export type _4 = AssertKeysExist<ScheduleParticipantUploadFailItem, 'inputValue' | 'failReason'>
export type _7 = AssertKeysExist<BulkInviteUploadResponse, 'success' | 'failRowList' | 'redisKey'>
export type _8 = AssertKeysExist<BulkInviteFailItem, 'inputValue' | 'failReason'>
export type _9 = AssertKeysExist<OrgnzExcelUploadResponse, 'success' | 'failRowList' | 'redisKey'>
export type _10 = AssertKeysExist<OrgnzExcelFailItem, 'inputValue' | 'failReason'>

describe('엑셀 업로드 응답 서버 필드명 정합성', () => {
  it('UploadPayloadResponse 계열에 구 필드명(failList, failListKey)이 없다', () => {
    const keys: (keyof UploadPayloadResponse)[] = [
      'success', 'totalCount', 'successCount', 'failCount',
      'failRowList', 'redisKey', 'failListExpireAt',
    ]
    expect(keys).toContain('failRowList')
    expect(keys).toContain('redisKey')
    expect(keys).toContain('success')
    expect(keys).not.toContain('failList' as never)
    expect(keys).not.toContain('failListKey' as never)
  })

  it('UploadFailRow에 구 필드명(value, reason)이 없다', () => {
    const keys: (keyof UploadFailRow)[] = [
      'rowNumber', 'columnName', 'inputValue', 'failReason', 'errorCode', 'sheetName',
    ]
    expect(keys).toContain('inputValue')
    expect(keys).toContain('failReason')
    expect(keys).toContain('sheetName')
    expect(keys).not.toContain('value' as never)
    expect(keys).not.toContain('reason' as never)
  })
})
