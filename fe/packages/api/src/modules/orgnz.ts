import type { components } from '../generated/openapi'
import { apiPost, apiPostBlob, apiPostFormData } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'
import type { UploadFailRow, UploadPayloadResponse } from '../types/excel-upload'
import type { BaseSearchDto } from '../types/index'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 조직 목록 항목 (getOrgnzList) */
export interface OrgnzListItem {
  orgnzNo: number
  /** 소속 회사 PK (OrgnzListDtoV1 — getOrgnzList 응답에 포함). 그룹 상세 진입 시 회사 스코핑용 */
  clientNo?: number
  clientCode?: string
  clientName?: string
  orgnzCode?: string
  orgnzName: string
  /** 조직 대표 (이름(이메일)) */
  representativeInfo?: string
  memberCount?: number
  /** yyyymmdd */
  orgnzRegDate?: string
  serviceStatus?: string
  /** yyyymmdd */
  serviceStartDate?: string
  orgnzLevel?: number
  /** 정렬 순서 (서버 OrgnzListDtoV1.sortOrder) */
  sortOrder?: number
}

export type OrgnzListResponse = PageResponse<OrgnzListItem>

/** 조직 상세 (getOrgnz) */
export interface OrgnzDetailResponse {
  orgnzNo: number
  orgnzCode?: string
  orgnzName: string
  clientName?: string
  serviceStatus?: string
  /** yyyymmdd or '-' */
  orgnzRegDate?: string
  /** yyyymmdd or '-' */
  serviceStartDate?: string
  /** yyyymmdd or '-' */
  serviceEndDate?: string
}

/** 조직 트리 노드 (getOrgnzTree, 재귀) */
export interface OrgnzTreeNode {
  orgnzNo: number
  orgnzCode?: string
  orgnzName: string
  orgnzLevel?: number
  parentOrgnzNo?: number
  /** 하위조직 누적 구성원 수 */
  memberCount?: number
  children?: OrgnzTreeNode[]
}

export type OrgnzTreeResponse = PageResponse<OrgnzTreeNode>

/** 조직별 구성원 항목 (getOrgnzMembers) */
export interface OrgnzMemberItem {
  userNo: number
  userClientNo: number
  userCode?: string
  userName: string
  /** 직급 코드 */
  officePosition?: string
  /** 직책 코드 */
  officeDuty?: string
}

export type OrgnzMembersResponse = PageResponse<OrgnzMemberItem>

// ─── Read API ────────────────────────────────────────────────────────────────

/**
 * 조직 목록 검색 항목 (BaseVO.searchList 단일 항목).
 * Gateway OAS searchKey = string — 허용 토큰은 백엔드 정본.
 */
export interface OrgnzListSearchItem extends BaseSearchDto {}

/**
 * 조직 목록 조회 요청 — 서버 OrgnzManageListRequestV1 (codegen Pick + searchList 보강).
 * `searchList`의 `searchKey`는 OAS `string` — 허용 토큰은 백엔드 정본.
 * targetClientNo: 대상 회사 clientNo. 미전달 시 JWT 컨텍스트 기준. OWNER 외 권한은 입력 무시(서버 정본).
 */
export type GetOrgnzListRequest = Pick<
  components['schemas']['OrgnzManageListRequestV1'],
  'pageNum' | 'pageSize' | 'pageStart' | 'targetClientNo'
> & {
  searchList?: OrgnzListSearchItem[]
}

/**
 * POST .../orgnz/manage/getOrgnzList — 조직 목록 조회
 * @param params - 페이지네이션 및 검색 조건
 * @returns 조직 목록 (페이징)
 */
export const getOrgnzList = (params: GetOrgnzListRequest = {}): Promise<OrgnzListResponse> =>
  apiPost('/orgnz/manage/getOrgnzList', params)

/**
 * POST .../orgnz/manage/getOrgnz — 조직 상세 조회
 * @param orgnzNo - 조직 번호
 * @returns 조직 상세 정보
 */
export const getOrgnz = (orgnzNo: number): Promise<OrgnzDetailResponse> =>
  apiPost('/orgnz/manage/getOrgnz', { orgnzNo })

/**
 * POST .../orgnz/manage/getOrgnzTree — 조직 트리 조회 (레벨 0 포함, 재귀 children)
 * @param params - `targetClientNo`·`orgnzNo` 등 (Gateway `OrgnzTreeRequestV1`). 미전달 시 JWT 컨텍스트 기준.
 * @returns 조직 트리 목록
 */
export const getOrgnzTree = (
  params: { targetClientNo?: number; orgnzNo?: number } = {}
): Promise<OrgnzTreeResponse> =>
  apiPost('/orgnz/manage/getOrgnzTree', params)

/**
 * POST .../orgnz/manage/getOrgnzMemberList — 조직별 구성원 조회
 * @param orgnzNo - 조직 번호
 * @param params - 페이지네이션 조건
 * @returns 조직 구성원 목록 (페이징)
 */
export const getOrgnzMemberList = (
  orgnzNo: number,
  params: { pageNum?: number; pageSize?: number } = {}
): Promise<OrgnzMembersResponse> =>
  apiPost('/orgnz/manage/getOrgnzMemberList', { orgnzNo, ...params })

// ─── Write API ───────────────────────────────────────────────────────────────

/**
 * POST .../orgnz/manage/updateOrgnzName — 조직명 수정 (max 30자)
 * @param params - 조직 번호 및 변경할 조직명
 * @returns void
 */
export const updateOrgnzName = (params: {
  orgnzNo: number
  orgnzName: string
}): Promise<void> =>
  apiPost('/orgnz/manage/updateOrgnzName', params)

/**
 * POST .../orgnz/manage/updateStateOrgnz — 조직 삭제 (논리 삭제, 하위 전체 포함, 구성원 있으면 불가)
 * @param orgnzNo - 삭제할 조직 번호
 * @returns void
 */
export const updateStateOrgnz = (orgnzNo: number): Promise<void> =>
  apiPost('/orgnz/manage/updateStateOrgnz', { orgnzNo })

/**
 * POST .../orgnz/manage/updateMoveMembers — 구성원 조직 이동
 * @param params - 이동 대상 구성원 목록 및 대상 조직 번호
 * @returns void
 */
export const updateMoveMembers = (params: {
  userClientNoList: number[]
  targetOrgnzNo: number
}): Promise<void> =>
  apiPost('/orgnz/manage/updateMoveMembers', params)

// ─── File API ────────────────────────────────────────────────────────────────

/** 조직 일괄 업로드 실패 항목 — OpenAPI `UploadFailRow` */
export type OrgnzExcelFailItem = UploadFailRow

/**
 * 조직 일괄 업로드 응답 — OpenAPI `UploadPayloadResponse` + 일부 필드 런타임 null
 * (`extends` 불가: 베이스의 `failRowList`에 `null`을 합치기 위해 Omit 교차)
 */
export type OrgnzExcelUploadResponse = Omit<
  UploadPayloadResponse,
  'failRowList' | 'redisKey' | 'failListExpireAt'
> & {
  failRowList?: UploadFailRow[] | null
  redisKey?: string | null
  failListExpireAt?: string | null
}

/** @alias OrgnzExcelUploadResponse — 서버 HTML 명세 표기명 */
export type ExcelUploadResponse = OrgnzExcelUploadResponse

/**
 * POST .../orgnz/file/downloadOrgnzTemplate — 조직 일괄등록 템플릿 다운로드
 * @returns 엑셀 템플릿 Blob
 */
export const downloadOrgnzTemplate = (): Promise<Blob> =>
  apiPostBlob('/orgnz/file/downloadOrgnzTemplate')

/**
 * POST .../orgnz/file/uploadOrgnzExcel — 조직 일괄 업로드 (multipart)
 * @param file - 업로드할 엑셀 파일
 * @param targetClientNo - 대상 회사 clientNo. null/미전달이면 본인 회사로 fallback. OWNER 외 권한은 입력 무시
 * @returns 업로드 결과 (성공/실패 건수, 실패 행 목록)
 */
export const uploadOrgnzExcel = (
  file: File,
  targetClientNo?: number
): Promise<OrgnzExcelUploadResponse> =>
  apiPostFormData<OrgnzExcelUploadResponse>(
    '/orgnz/file/uploadOrgnzExcel',
    file,
    targetClientNo != null ? { targetClientNo } : undefined
  )

/**
 * POST .../orgnz/file/downloadExcelOrgnzList — 조직 목록 엑셀 다운로드
 * @param targetClientNo - 대상 회사 clientNo. null/미전달이면 본인 회사로 fallback. OWNER 외 권한은 입력 무시
 * @returns 조직 목록 엑셀 Blob
 */
export const downloadExcelOrgnzList = (targetClientNo?: number): Promise<Blob> =>
  apiPostBlob(
    '/orgnz/file/downloadExcelOrgnzList',
    targetClientNo != null ? { targetClientNo } : undefined
  )

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양 유지 + 키 존재만 서버 스키마로 검증.

export type OrgnzOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<OrgnzListItem, components['schemas']['OrgnzListDtoV1']>>,
  ExpectTrue<KeysMatchServer<OrgnzDetailResponse, components['schemas']['OrgnzDetailResponseV1']>>,
  ExpectTrue<KeysMatchServer<OrgnzTreeNode, components['schemas']['OrgnzManageTreeDtoV1']>>,
  ExpectTrue<KeysMatchServer<OrgnzMemberItem, components['schemas']['OrgnzMemberListDtoV1']>>,
  ExpectTrue<KeysMatchServer<OrgnzListSearchItem, components['schemas']['SearchDto']>>,
]
