import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'
import type { PageResponse } from '../types/api'

// ─── 서비스 이용 상태 ─────────────────────────────────────────────────────────

/** 서비스 이용 상태 요청 필터 (WAITING | ACTIVE | TERMINATED) */
export type ServiceStatusFilter = 'WAITING' | 'ACTIVE' | 'TERMINATED'

/** 서비스 이용 상태 응답 코드 (W: 이용대기, A: 이용중, T: 이용종료) */
export type ServiceStatusCode = 'W' | 'A' | 'T'

// ─── 타입 ────────────────────────────────────────────────────────────────────

export interface Client {
  clientNo: number
  clientCode: string
  /** 회사 유형 (C: Corporate) */
  clientType: string
  bizRegNo: string
  clientName: string
  /** 영문 회사명 (소문자 영문+숫자, 1~200자) */
  clientNameEnglish: string
  representativeName?: string
  clientStartDate: string
  representativeTelephoneNumber: string
  zipCode: string
  address: string
  addressDetail?: string
  /** 변경 사유 (수정 이력용 optional 필드) */
  changeReason?: string
  serviceStatus: ServiceStatusCode
  serviceStartDate?: string
  serviceEndDate?: string
  regAt: string
  regUserNo: number
  modAt: string
  modUserNo: number
}

export type GetClientListResponse = PageResponse<Client>

/** 명세 `ClientDetailResponse` (= ClientVO / getClient 응답) */
export type ClientDetailResponse = Client

/**
 * 회사 정보 수정 요청 — 서버 ClientManageUpdateRequestV1 (codegen Pick + required 보강).
 * representativeName·zipCode 는 OAS optional 이나 FE 폼 계약상 필수 — & 재선언으로 required 유지.
 */
export type UpdateClientRequest = Pick<
  components['schemas']['ClientManageUpdateRequestV1'],
  | 'clientNo'
  | 'bizRegNo'
  | 'clientName'
  | 'clientNameEnglish'
  | 'representativeName'
  | 'clientStartDate'
  | 'representativeTelephoneNumber'
  | 'zipCode'
  | 'address'
  | 'addressDetail'
  | 'changeReason'
> & {
  representativeName: string
  zipCode: string
}

// ─── Read API ────────────────────────────────────────────────────────────────

/** getClientList searchList 허용 토큰 (server-docs `clientController.html` 정본). `BIZ_REG_NO` 는 `searchType: 'E'` 전용 (SearchableEncrypt 해시 매칭). */
export type ClientListSearchKey = 'CLIENT_NAME' | 'CLIENT_CODE' | 'BIZ_REG_NO'

/** Gateway `SearchDto.searchType`. `E` = equals, `L` = like (LIKE %v%). */
export type SearchType = 'E' | 'L'

/** Gateway `SearchDto` / BaseVO `searchList` 항목. */
export interface ClientListSearchItem {
  searchKey: ClientListSearchKey
  searchValue: string
  searchType: SearchType
}

/** 회사 목록 조회 요청 — 서버 ClientSearchRequestV1 (codegen Pick + 리터럴·searchList 보강) */
export type GetClientListRequest = Pick<
  components['schemas']['ClientSearchRequestV1'],
  'serviceStatus' | 'pageNum' | 'pageSize' | 'pageStart'
> & {
  serviceStatus?: ServiceStatusFilter
  searchList?: ClientListSearchItem[]
}

/**
 * POST .../client/getClientList — 회사 목록 조회
 * @param data - 검색 조건 (`searchList`·서비스 상태·페이지)
 * @returns 회사 목록 페이지 응답
 */
export const getClientList = (data: GetClientListRequest = {}): Promise<GetClientListResponse> =>
  apiPost('/client/getClientList', data)

/**
 * POST .../client/getClient — 회사 상세 조회 (clientController.html 명세)
 * @param clientNo - 회사 번호
 * @returns 회사 상세 정보
 */
export const getClient = (clientNo: number): Promise<Client> =>
  apiPost('/client/getClient', { clientNo })

// ─── Write API ───────────────────────────────────────────────────────────────

/**
 * POST .../client/manage/updateClient — 회사 정보 수정 (Back-office)
 * @param data - 회사 수정 요청 데이터
 * @returns 수정된 회사 상세 정보
 */
export const updateClient = (
  data: UpdateClientRequest & { serviceStatus?: Exclude<ServiceStatusCode, 'W'> }
): Promise<ClientDetailResponse> =>
  apiPost('/client/manage/updateClient', data)

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────
// 응답/DTO 는 FE 모양 유지 + 키 존재만 서버 스키마로 검증.

export type ClientManageOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<Client, components['schemas']['ClientVO']>>,
  ExpectTrue<KeysMatchServer<ClientListSearchItem, components['schemas']['SearchDto']>>,
]


