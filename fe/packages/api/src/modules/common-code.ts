import { apiPostSys } from '../http/api-client'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** 서버 스펙 기준 CommonCodeDto 필드 (system/commonCodeController 기준) */
export interface CommonCodeDto {
  codeId: string
  codeName: string
  codeDescription?: string | null
  codeNickname?: string | null
  useYn: 'Y' | 'N'
  displayYn?: 'Y' | 'N'
  sortOrder?: number | null
  extension1?: string | null
  extension2?: string | null
  extension3?: string | null
  extension4?: string | null
  extension5?: string | null
}

// ─── 레거시 호환 타입 (기존 FE 코드와의 호환을 위해 별칭 제공) ─────────────────

/** @deprecated CommonCodeDto 사용 권장 */
export type CommonCodeItem = CommonCodeDto & {
  /** 레거시 필드 – extension1 대체용 아이콘 */
  icon?: string
}

/** 서버 codeGroup + 스토어 키 (직급은 HR 저장 시에도 동일 `OFFICE_POSITION` 사용) */
export type CommonCodeType =
  | 'OFFICE_POSITION'
  | 'OFFICE_DUTY'
  | 'GENDER'
  | 'EVENT_PROGRESS_STATUS'
  | 'EVENT_STATUS'
  | 'EVENT_ROLE'
  | 'PARTICIPATION_STATUS'
  | 'MEMBERSHIP_STATUS'
  | 'SERVICE_STATUS'
  | 'ROLE'
  | 'TRANSPORT_TYPE'
  | 'SCHEDULE_TYPE'
  | 'SCHEDULE_CLASSIFICATION'
  | 'OPTION_SCHEDULE_SELECTION_TYPE'
  | 'CLIENT_TYPE'
  | 'SUBSCRIPTION_STATUS'
  | 'BILLING_CYCLE'
  | 'INVITE_STATUS'
  | 'ACCEPT_STATUS'
  | 'ORGNZ_ROLE'    // FALLBACK 전용 (서버 미제공 — ROLE 사용 권장)
  | (string & Record<never, never>)

export type CommonCodeAllResponse = Record<string, CommonCodeDto[]>
export type CommonCodeMap = Partial<Record<string, CommonCodeDto[]>>

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../commonCode/getCommonCodeGroupedList — 전체 공통코드 그룹별 조회
 *
 * - 인증: JWT (ACCESS_TOKEN) — clientNo 서버에서 자동 추출
 *   - OWNER: GLOBAL (전체)
 *   - 그 외: 본인 clientNo 기준
 * - Redis 캐시: Soft TTL 12h / Hard TTL 24h
 * - 앱 로드 시 1회 호출 후 Zustand store에 저장
 *
 * @returns 코드 그룹별 공통코드 전체 맵
 */
export const getCommonCodeGroupedList = (): Promise<CommonCodeAllResponse> =>
  apiPostSys('/commonCode/getCommonCodeGroupedList')

/**
 * POST .../commonCode/cache/refresh — 공통코드 캐시 수동 갱신 (OWNER/ADMIN 전용)
 *
 * @param clientNo - 선택 — OWNER는 전체 갱신, ADMIN 이하는 JWT의 clientNo 사용
 * @returns void
 */
export const refresh = (clientNo?: number): Promise<void> =>
  apiPostSys('/commonCode/cache/refresh', { ...(clientNo !== undefined && { clientNo }) })
