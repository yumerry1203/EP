import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** getHrCodeList 응답의 공통코드 행  */
export interface HrCode {
  codeGroup?: string
  codeId: string
  codeName: string
  codeDescription?: string | null
  codeNickname?: string | null
  useYn?: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder: number
}

export interface HrCodeListsResponse {
  positionList: HrCode[]
  /** 직책(OFFICE_DUTY) 목록 */
  dutyList: HrCode[]
}

/** 직급/직책 통합 조회 요청 — 서버 HrCodeListRequestV1 (codegen Pick). targetClientNo: null/0이면 본인 회사 fallback, OWNER 외 입력 무시 */
export type HrCodeListRequest = Pick<
  components['schemas']['HrCodeListRequestV1'],
  'targetClientNo'
>

/** 직급/직책 저장 항목 — 서버 HrCodeItemDtoV1 (codegen Pick. codeId 생략=신규) */
export type HrCodeItemDto = Pick<
  components['schemas']['HrCodeItemDtoV1'],
  'codeId' | 'codeName'
>

/** 직급/직책 목록 통합 저장 요청 — Gateway `HrCodeSaveRequestV1` (`positionList`·`dutyList`) */
export interface SaveHrCodeListRequest {
  /** 직급 목록 (순서 유지) */
  positionList: HrCodeItemDto[]
  /** 직책 목록 (순서 유지) */
  dutyList: HrCodeItemDto[]
}

// ─── API ─────────────────────────────────────────────────────────────────────

/**
 * POST .../hrCode/getHrCodeList — 직급·직책 목록 통합 조회
 * @param data - 요청 데이터 (회사 번호 등)
 * @returns 직급·직책 목록
 */
export const getHrCodeList = (data: HrCodeListRequest = {}): Promise<HrCodeListsResponse> =>
  apiPost('/hrCode/getHrCodeList', data)

/**
 * POST .../hrCode/insertInitBulkHrCodeList — 직급·직책 목록 통합 저장 (owner, admin)
 * @param data - 저장할 직급·직책 목록 데이터
 * @returns void
 */
export const insertInitBulkHrCodeList = (data: SaveHrCodeListRequest): Promise<void> =>
  apiPost('/hrCode/insertInitBulkHrCodeList', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// SaveHrCodeListRequest 는 중첩 FE DTO 뿐(스칼라 0) — Pick 무의미, 키 가드만.

export type HrCodeOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<HrCode, components['schemas']['CodeVO']>>,
  ExpectTrue<KeysMatchServer<HrCodeListsResponse, components['schemas']['PositionTitleListResponseV1']>>,
  ExpectTrue<KeysMatchServer<SaveHrCodeListRequest, components['schemas']['HrCodeSaveRequestV1']>>,
]
