/**
 * features/company/group - 구성원·그룹 관련 타입
 * FSD: feature 로컬 타입만 정의 (공통 타입은 `@/shared/types/*`에서 직접 import — 재export 금지, ARCHITECTURE 규칙 3)
 */

/** 구성원 목록에서 열리는 팝업 타입 */
export type MemberListModalType = null | 'inviteMember' | 'resultInvitation'

/** 단건 초대 결과 */
export interface InviteResult {
  success: boolean
}
