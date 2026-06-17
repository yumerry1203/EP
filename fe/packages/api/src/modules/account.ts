import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'
import type { ExpectTrue, KeysMatchServer } from '../types/openapi-guard'

// ─── 타입 ────────────────────────────────────────────────────────────────────

export interface EmailInfo {
  email: string
  regAt: string
}

export interface FindIdResponse {
  emailInfoList: EmailInfo[]
}

// ─── API 함수 ────────────────────────────────────────────────────────────────

/**
 * POST .../account/getFindId — 아이디 찾기 (공개 API)
 * @param name - 사용자 이름
 * @param phoneNumber - 휴대전화번호
 * @param authKey - SMS 인증 키
 * @returns 이메일 정보 목록
 */
export const getFindId = (
  name: string,
  phoneNumber: string,
  authKey: string
): Promise<FindIdResponse> =>
  apiPost('/account/getFindId', { name, phoneNumber, authKey })

/**
 * POST .../account/updateResetPassword — 비밀번호 재설정 (공개 API)
 * @param authKey - SMS 인증 키
 * @param email - 이메일 주소
 * @param newPassword - 새 비밀번호
 * @param confirmPassword - 새 비밀번호 확인
 * @returns void
 */
export const updateResetPassword = (
  authKey: string,
  email: string,
  newPassword: string,
  confirmPassword: string
): Promise<void> =>
  apiPost('/account/updateResetPassword', { authKey, email, newPassword, confirmPassword })

// ─── OpenAPI 키 정합 가드 (컴파일 전용 — types/openapi-guard.ts 참조) ─────────

export type AccountOpenApiKeyGuards = [
  ExpectTrue<KeysMatchServer<EmailInfo, components['schemas']['EmailInfoDtoV1']>>,
  ExpectTrue<KeysMatchServer<FindIdResponse, components['schemas']['FindIdResponseV1']>>,
]
