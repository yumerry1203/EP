import type { components } from '../generated/openapi'
import { apiPost } from '../http/api-client'

// ─── 단체복 (self) ────────────────────────────────────────────────────────────

/**
 * 단체복 변경 요청 — 서버 ParticipantUniformSelectRequestV1 (POST event/participant/self/updateParticipantUniform).
 * 생성 타입(OpenAPI codegen)에서 의미 필드만 Pick — base/pagination 상속 노이즈 제외.
 * 서버가 필드명을 바꾸면(예: eventCode→eventNo) Pick 키가 컴파일 에러 → 드리프트 즉시 검출.
 */
export type ParticipantUniformSelectRequest = Pick<
  components['schemas']['ParticipantUniformSelectRequestV1'],
  'eventCode' | 'uniformOptionNo'
>

/**
 * POST .../event/participant/self/updateParticipantUniform — 참가자 본인 단체복 옵션 변경.
 * 로그인 Step4(`step/updateParticipantUniform`)·마이페이지(`mypage/updateMyUniform`)와 별개의 self 엔드포인트.
 */
export const updateParticipantUniform = (
  params: ParticipantUniformSelectRequest,
): Promise<void> => apiPost('/event/participant/self/updateParticipantUniform', params)

// ─── 옵션일정 (self) ──────────────────────────────────────────────────────────

/**
 * 옵션일정 선택 요청 — 서버 OptionScheduleSelectRequestV1 (POST event/participant/self/updateScheduleOption).
 * 생성 타입(OpenAPI codegen)에서 의미 필드만 Pick. 서버 필드명 변경 시 컴파일 에러.
 */
export type OptionScheduleSelectRequest = Pick<
  components['schemas']['OptionScheduleSelectRequestV1'],
  'optionScheduleCode' | 'optionScheduleItemNo'
>

/**
 * POST .../event/participant/self/updateScheduleOption — 참가자 본인 옵션일정 항목 선택/변경.
 * 로그인 Step5(`step/updateScheduleOption`)와 별개의 self 엔드포인트.
 */
export const updateScheduleOption = (
  params: OptionScheduleSelectRequest,
): Promise<void> => apiPost('/event/participant/self/updateScheduleOption', params)
