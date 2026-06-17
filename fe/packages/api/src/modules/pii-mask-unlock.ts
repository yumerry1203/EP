import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

/** PII 마스킹 해제 요청 — 서버 MaskUnlockRequestV1 (codegen Pick). unmaskingReason: 공통코드 UNMASKING_REASON codeId (CT/IN/ER/ETC) */
export type GrantMaskUnlockRequest = Pick<
  components['schemas']['MaskUnlockRequestV1'],
  'authKey' | 'unmaskingReason'
>

/** PII 마스킹 해제 응답 */
export interface MaskUnlockResponse {
  /** 해제 승인 시각 (YYYYMMDDHHmmss, 예: 20260506162434) */
  grantedAt: string
  /** 해제 만료 시각 (YYYYMMDDHHmmss, 예: 20260506162434) */
  expiresAt: string
  /** TTL (초) */
  ttlSeconds: number
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../security/pii/grantMaskUnlock — PII 마스킹 해제 (10분 TTL)
 * @param data - 마스킹 해제 요청 (인증 키, 사유)
 * @returns 해제 승인·만료 시각 및 TTL
 */
export const grantMaskUnlock = (data: GrantMaskUnlockRequest): Promise<MaskUnlockResponse> =>
  apiPost('/security/pii/grantMaskUnlock', data)

/**
 * POST .../security/pii/refreshMaskUnlock — PII 마스킹 해제 TTL 갱신 (SMS 재인증 불필요)
 * 기존 grant가 활성 상태일 때 TTL을 10분으로 재연장한다.
 * Rate limit: grantMaskUnlock과 공유 (1시간 5회 합산)
 * @returns 갱신된 해제 승인·만료 시각 및 TTL
 */
export const refreshMaskUnlock = (): Promise<MaskUnlockResponse> =>
  apiPost('/security/pii/refreshMaskUnlock')

/**
 * POST .../security/pii/revokeMaskUnlock — PII 마스킹 해제 취소 (멱등)
 * @returns void
 */
export const revokeMaskUnlock = (): Promise<void> =>
  apiPost('/security/pii/revokeMaskUnlock')

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type PiiMaskUnlockOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<MaskUnlockResponse, components['schemas']['MaskUnlockResponseV1']>>,
]
