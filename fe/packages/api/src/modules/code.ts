import { apiPost } from '../http/api-client'

// ─── 타입 ────────────────────────────────────────────────────────────────────

export interface CodeMngmn {
  codeGroup: string
  codeGroupName: string
  codeGroupDescription?: string
  useYn: 'Y' | 'N'
  displayYn: 'Y' | 'N'
  sortOrder: number
}

export interface Code {
  codeGroup: string
  codeId: string
  codeName: string
  codeDescription?: string
  codeNickname?: string
  useYn: 'Y' | 'N'
  displayYn: 'Y' | 'N'
  sortOrder: number
  extension1?: string
  extension2?: string
  extension3?: string
  extension4?: string
  extension5?: string
}

// ─── Read API ────────────────────────────────────────────────────────────────

/**
 * POST .../code/getCodeManagementList — 코드 그룹 관리 목록 조회
 * @param data - 검색 조건 (코드 그룹, 그룹명, 사용 여부)
 * @returns 코드 그룹 관리 목록
 */
export const getCodeManagementList = (data: {
  codeGroup?: string
  codeGroupName?: string
  useYn?: 'Y' | 'N'
} = {}): Promise<CodeMngmn[]> =>
  apiPost('/code/getCodeManagementList', data)

/**
 * POST .../code/getCodeManagement — 코드 그룹 관리 단건 조회
 * @param codeGroup - 코드 그룹 ID
 * @returns 코드 그룹 관리 상세
 */
export const getCodeManagement = (codeGroup: string): Promise<CodeMngmn> =>
  apiPost('/code/getCodeManagement', { codeGroup })

/**
 * POST .../code/getCodeList — 코드 그룹 내 코드 목록 조회
 * @param codeGroup - 코드 그룹 ID
 * @returns 코드 목록
 */
export const getCodeList = (codeGroup: string): Promise<Code[]> =>
  apiPost('/code/getCodeList', { codeGroup })

// ─── Write API ───────────────────────────────────────────────────────────────

/**
 * POST .../code/insertCodeManagement — 코드 그룹 관리 등록
 * @param data - 등록할 코드 그룹 정보
 * @returns void
 */
export const insertCodeManagement = (data: {
  codeGroup: string
  codeGroupName: string
  codeGroupDescription?: string
  useYn?: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder?: number
}): Promise<void> =>
  apiPost('/code/insertCodeManagement', data)

/**
 * POST .../code/updateCodeManagement — 코드 그룹 관리 수정
 * @param data - 수정할 코드 그룹 정보
 * @returns void
 */
export const updateCodeManagement = (data: {
  codeGroup: string
  codeGroupName: string
  codeGroupDescription?: string
  useYn?: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder?: number
}): Promise<void> =>
  apiPost('/code/updateCodeManagement', data)

/**
 * POST .../code/deleteCodeManagement — 코드 그룹 관리 삭제
 * @param codeGroup - 삭제할 코드 그룹 ID
 * @returns void
 */
export const deleteCodeManagement = (codeGroup: string): Promise<void> =>
  apiPost('/code/deleteCodeManagement', { codeGroup })

/**
 * POST .../code/insertCode — 코드 등록
 * @param data - 등록할 코드 정보
 * @returns void
 */
export const insertCode = (data: {
  codeGroup: string
  codeId: string
  codeName: string
  codeDescription?: string
  codeNickname?: string
  useYn?: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder?: number
  extension1?: string; extension2?: string; extension3?: string; extension4?: string; extension5?: string
}): Promise<void> =>
  apiPost('/code/insertCode', data)

/**
 * POST .../code/updateCode — 코드 수정
 * @param data - 수정할 코드 정보
 * @returns void
 */
export const updateCode = (data: {
  codeGroup: string
  codeId: string
  codeName: string
  codeDescription?: string
  useYn?: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder?: number
}): Promise<void> =>
  apiPost('/code/updateCode', data)

/**
 * POST .../code/deleteCode — 코드 삭제
 * @param data - 삭제할 코드 그룹 ID 및 코드 ID
 * @returns void
 */
export const deleteCode = (data: { codeGroup: string; codeId: string }): Promise<void> =>
  apiPost('/code/deleteCode', data)
