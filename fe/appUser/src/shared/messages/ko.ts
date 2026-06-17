/**
 * 사용자 노출 문구 카탈로그 (standards-upgrade/06)
 *
 * - 범위: **프론트 자체 발생 문구만** — 성공 toast·FE 가드/검증·빈 상태. (로그·주석·테스트 단언 제외)
 * - **API 에러 문구는 서버 담당** — 비즈 에러는 서버가 사용자용 message 를 항상 제공(실측). FE 에러 폴백은 두지 않는다(2026-06-13 errorFallback 폐기).
 * - 키 체계: `도메인.행위` (예: MSG.profile.updated) — conventions.md §문구 카탈로그
 * - web 과 공유하지 않음 (web=경어체 Alert, app=짧은 toast — 톤 상이. 키 체계만 컨벤션 공유)
 */
export const MSG = {
  auth: {
    loggedIn: '로그인되었습니다.',
    loggedOut: '로그아웃 되었습니다.',
    verified: '인증이 완료되었습니다.',
    resetPwAuthMissing: '인증 정보가 없습니다. 비밀번호 찾기를 다시 진행해 주세요.',
    inviteInfoInvalid: '초대 정보가 올바르지 않습니다.',
  },
  org: {
    changed: '조직이 변경되었습니다.',
    withdrawalRequested: '조직 탈퇴 신청이 접수되었습니다.',
    withdrawalRequestedGuide: '관리자 승인 후 해당 조직 접근이 불가합니다.',
  },
  phone: {
    smsSent: '인증 문자가 발송되었습니다.',
    changed: '휴대전화번호가 변경되었습니다.',
    authInfoMissing: '인증 정보가 없습니다. 다시 시도해 주세요.',
  },
  profile: {
    updated: '프로필 정보가 수정되었습니다.',
  },
  event: {
    participationAccepted: '행사 참석이 등록되었습니다.',
    participationRejected: '행사 불참이 등록되었습니다.',
    optionScheduleSelected: '옵션일정 선택이 반영되었습니다.',
    detailNotLoaded: '행사 정보를 불러온 후 다시 시도해 주세요.',
  },
  eventInvite: {
    accepted: '행사 초대를 수락했습니다.',
    rejected: '행사 초대를 거절했습니다.',
  },
  termsReagree: {
    agreed: '약관 동의가 완료되었습니다.',
    requiredNotAllAgreed: '필수 약관에 모두 동의해 주세요.',
    noneSelected: '동의할 약관을 선택해 주세요.',
  },
  signup: {
    insufficientInfo: '회원가입 사전 정보가 부족합니다. 초대 링크를 통해 다시 시도해 주세요.',
  },
} as const
