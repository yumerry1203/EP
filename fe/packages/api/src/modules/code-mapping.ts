import { apiPost } from '../http/api-client'

// ─── 타입 (CodeMappingVO, docs-api/biz/code/codeMappingController.html) ─────

export interface CodeMappingVo {
  mappingNo: number
  mappingGroup: string
  mappingGroupName?: string | null
  mappingId1: string
  mappingId2: string
  mappingId3?: string | null
  mappingId4?: string | null
  mappingId5?: string | null
  mappingName1?: string | null
  mappingName2?: string | null
  mappingName3?: string | null
  mappingName4?: string | null
  mappingName5?: string | null
  mappingDescription?: string | null
  sortOrder?: number | null
  useYn?: 'Y' | 'N'
}

export interface GetCodeMappingListRequest {
  mappingGroup?: string
  mappingGroupName?: string
  mappingId1?: string
  mappingId2?: string
  useYn?: 'Y' | 'N'
}

/** 등록·수정 요청 — Gateway `CodeMappingRequestV1`에 대응(`mappingGroupName` 미포함, 표시명은 mappingName* 로 전달) */
export interface InsertCodeMappingRequest {
  mappingGroup: string
  mappingId1: string
  mappingId2: string
  mappingId3?: string
  mappingId4?: string
  mappingId5?: string
  mappingName1?: string
  mappingName2?: string
  mappingName3?: string
  mappingName4?: string
  mappingName5?: string
  mappingDescription?: string
  sortOrder?: number
  useYn?: 'Y' | 'N'
}

export type UpdateCodeMappingRequest = InsertCodeMappingRequest & { mappingNo: number }

// ─── API 함수 — POST /{clientType}/{version}/code-mapping/* ──────────────────

/**
 * POST /{clientType}/{version}/code-mapping/getCodeMappingList
 * @param data - 매핑 목록 검색 조건
 * @returns 코드 매핑 목록
 */
export const getCodeMappingList = (
  data: GetCodeMappingListRequest = {}
): Promise<CodeMappingVo[]> =>
  apiPost('/code-mapping/getCodeMappingList', data)

/**
 * POST /{clientType}/{version}/code-mapping/getCodeMapping
 * @param mappingNo - 매핑 번호
 * @returns 코드 매핑 단건
 */
export const getCodeMapping = (mappingNo: number): Promise<CodeMappingVo> =>
  apiPost('/code-mapping/getCodeMapping', { mappingNo })

/**
 * POST /{clientType}/{version}/code-mapping/insertCodeMapping
 * @param data - 등록할 코드 매핑 데이터
 * @returns void
 */
export const insertCodeMapping = (data: InsertCodeMappingRequest): Promise<void> =>
  apiPost('/code-mapping/insertCodeMapping', data)

/**
 * POST /{clientType}/{version}/code-mapping/updateCodeMapping
 * @param data - 수정할 코드 매핑 데이터
 * @returns void
 */
export const updateCodeMapping = (data: UpdateCodeMappingRequest): Promise<void> =>
  apiPost('/code-mapping/updateCodeMapping', data)

/**
 * POST /{clientType}/{version}/code-mapping/deleteCodeMapping
 * @param mappingNo - 삭제할 매핑 번호
 * @returns void
 */
export const deleteCodeMapping = (mappingNo: number): Promise<void> =>
  apiPost('/code-mapping/deleteCodeMapping', { mappingNo })

/** 코드 매핑 일괄 삭제 (그룹) — Gateway `CodeMappingRequestV1` 필드 중 서버가 일괄 삭제에 사용하는 값만 전달 */
export interface DeleteBulkCodeMappingRequest {
  /** 삭제할 매핑 그룹 식별자 */
  mappingGroup: string
  /** OWNER 크로스 테넌트 시 대상 회사 (`ownerClientNo`) */
  ownerClientNo?: number
  /** 스키마 호환용(선택) — 게이트웨이 VO `required`에 포함된 경우에만 전달 */
  mappingNo?: number
}

/**
 * POST /{clientType}/{version}/code-mapping/deleteBulkCodeMapping
 * @param data - mappingGroup 기준 그룹 전체 삭제 요청
 * @returns void
 */
export const deleteBulkCodeMapping = (data: DeleteBulkCodeMappingRequest): Promise<void> =>
  apiPost('/code-mapping/deleteBulkCodeMapping', data)
