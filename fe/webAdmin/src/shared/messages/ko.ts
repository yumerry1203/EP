/**
 * 사용자 노출 문구 카탈로그 — webAdmin (standards-upgrade/06)
 *
 * - 범위: **프론트 자체 발생 문구만** — 성공/확인(confirm) Alert·FE 가드/검증·빈 상태.
 *   (로그·주석·테스트 단언·폼 라벨/placeholder 제외)
 * - **API 에러 문구는 서버 담당** — 비즈 에러는 서버가 사용자용 message 를 항상 제공.
 *   FE 에러 폴백은 두지 않는다(전역 `MutationCache.onError` 가 서버 message 그대로 표시).
 *   즉 `if (message) alert.error(message)` · `alert.error(action.message)` 같은 서버 message 패스through 는 카탈로그 대상이 아니다.
 * - 키 체계: `도메인.행위` (예: MSG.profile.updated) — conventions.md §문구 카탈로그. appUser 와 키 체계만 공유.
 *   - **버튼 라벨**(예/아니요/삭제/취소/닫기/확인)처럼 도메인 무관하게 반복되는 chrome 문구는 `MSG.common.*`.
 *   - **메시지 본문**은 도메인 네임스페이스(`MSG.schedule.*`). 동일 도메인 내 중복 문구는 한 키로 통합.
 *   - 도메인을 넘나드는 본문은 2번째 소비처가 생길 때 `common` 으로 승격(선제 생성 금지).
 * - app 과 파일 분리: web = 경어체 Alert, app(`appUser/src/shared/messages/ko.ts`) = 짧은 toast — 톤이 달라 공통 패키지로 올리지 않는다.
 * - 동적 조립 문구는 함수형 엔트리(예: `org.withdrawConfirmTitle(orgName)`, `schedule.participantBulkRegistered(count)`).
 * - 소비: `alert.success(MSG.profile.updated)` · `alert.confirm({ title: MSG.org.withdrawConfirmTitle(name), confirmText: MSG.common.yes, ... })`
 *
 * 도입 현황: web 전 도메인 이관 완료 (common · profile · password · mobileAuth · phone · org ·
 *   schedule(option 중첩) · transport · eventList · room · member · group · orgnz · hrCode · auth · masking · account · client).
 */
export const MSG = {
  /** 도메인 무관 반복 chrome 문구 (confirm 버튼 라벨 + 폼 미저장 종료 확인) */
  common: {
    yes: '예',
    no: '아니요',
    confirm: '확인',
    cancel: '취소',
    delete: '삭제',
    close: '닫기',
    /** 폼 미저장 종료 확인 — schedule·transport·event-list 공통 */
    discardUnsavedConfirm: '입력하신 내용이 저장되지 않습니다.\n취소하시겠습니까?',
  },
  profile: {
    updated: '수정되었습니다.',
  },
  password: {
    changed: '비밀번호 변경 완료되었습니다.\n다시 로그인해 주세요.',
  },
  mobileAuth: {
    codeSent: '인증번호가 발송되었습니다.',
    verified: '인증이 완료되었습니다.',
    codeInputRequired: '인증번호를 입력해 주세요.',
    sendCodeFirst: '인증번호를 먼저 발송해 주세요.',
    verifyTimeExpired: '인증 시간이 만료되었습니다. 재발송해 주세요.',
    sendSuccessTitle: '인증번호가 수신되지 않을 경우,\n입력하신 정보를 다시 확인해 주세요.',
    verifyFailed: '인증번호가 일치하지 않습니다.',
  },
  phone: {
    changed: '휴대전화번호가 변경되었습니다.',
    verifyRequired: '인증번호 인증을 완료한 후 변경해 주세요.',
  },
  org: {
    withdrawalRequested: '탈퇴 신청이 접수되었습니다.',
    withdrawalRequestedGuide: '대표 관리자의 승인 이후 조직 접근이 제한됩니다.',
    withdrawConfirmTitle: (orgName: string) => `${orgName} 조직에서 탈퇴하시겠습니까?`,
    withdrawConfirmDescription:
      '신청 후에는 취소가 불가하며,\n대표 관리자의 승인 후 탈퇴가 완료됩니다.',
  },
  schedule: {
    registered: '등록되었습니다.',
    updated: '수정되었습니다.',
    deleted: '삭제가 완료되었습니다.',
    canceled: '취소가 완료되었습니다.',
    deleteConfirm: '일정 삭제 시, 등록한 참가자 정보도 함께 삭제됩니다.\n삭제하시겠습니까?',
    cancelConfirm:
      '선택한 일정을 취소하시겠습니까?\n취소 시 행사 참가자에게도 취소 일정으로 공유됩니다.',
    cancelConfirmButton: '일정 취소',
    cancelOptionOnlyGuide: '옵션일정은 개별 카드에서 취소할 수 있어요.\n일반 일정을 선택해 주세요.',
    fullParticipationOptionBlockedGuide:
      '옵션일정은 전체참가 설정이 불가해요.\n일반 일정을 선택해 주세요.',
    fullParticipationDone: '전체 참가 설정이 완료되었습니다.',
    fullParticipationDoneExcludingOption: '옵션일정은 제외하고 일반 일정만 전체 참가로 설정했어요.',
    shareUnregisteredDate: '일정이 미등록된 날짜가 있습니다.\n일정을 다시 확인해 주세요.',
    shareParticipantNotRegistered:
      '참가자가 미등록된 일정이 있습니다.\n일정별 참가자를 다시 확인해 주세요.',
    shareConditionFallback: '일정 공유 조건을 확인해 주세요.',
    shareConfirm:
      '등록하신 일정을 참가자 앱에 공유할까요?\n공유 이후 변경 사항은 자동으로 앱에 반영됩니다.',
    shareConfirmButton: '예, 공유할게요',
    shared: '일정 공유가 완료되었습니다.',
    participantRegistered: '일정 참가자 등록이 완료되었습니다.',
    participantBulkRegistered: (count: number) => `일괄 등록이 완료되었습니다. 총 ${count}건`,
    option: {
      invalidEventDate: '행사 날짜를 확인할 수 없습니다.',
      setLoadFailed: '옵션일정 세트 정보를 불러오지 못했습니다.',
      targetNotRegistered: '접수 대상자가 등록되지 않았습니다. 접수 대상자를 먼저 등록해 주세요.',
      noEventCode: '선택된 행사 코드가 없습니다. 행사를 다시 선택해 주세요.',
      setSubmitConfirm: (isEdit: boolean) =>
        isEdit ? '입력한 정보로 수정하시겠습니까?' : '입력한 정보로 등록하시겠습니까?',
      itemDeleteConfirm: '옵션 일정을 삭제하시겠습니까?',
      itemCancelConfirm:
        '옵션 일정을 취소하시겠습니까?\n취소 시 행사 참가자에게도 취소 일정으로 공유됩니다.',
      setDeleteConfirm:
        '옵션 일정 세트를 삭제하면 해당 세트의 모든 일정이 삭제됩니다.\n삭제하시겠습니까?',
      autoAssignOrderSaved: '자동 배정 순서가 저장되었습니다.',
      itemParticipantRegistered: '옵션일정 참가자 등록이 완료되었습니다.',
      targetBulkRegistered: '접수 대상자 일괄 등록이 완료되었습니다.',
      targetUpdated: '접수 대상자 수정이 완료되었습니다.',
    },
  },
  transport: {
    saved: (isEdit: boolean) =>
      isEdit ? '교통수단이 수정되었습니다.' : '교통수단이 등록되었습니다.',
    deleted: '선택한 교통수단이 삭제되었습니다.',
    deleteConfirmTitle: '선택한 교통수단을 삭제하시겠습니까?',
    deleteBlockedAssigned: '이미 배정된 인원이 있습니다. 배정 취소 후 삭제 가능합니다.',
    selectEventFirst: '행사를 선택해 주세요.',
    assigned: '교통수단 배정이 완료되었습니다.',
    noAssignmentChange: '변경된 배정 내역이 없습니다.',
    assignConfirm:
      '선택한 참가 인원을 해당 교통수단에 배정하시겠습니까?\n배정 취소 인원이 있을 경우, 취소 안내가 발송됩니다.',
    reassignCanceledPartial: '배정 취소는 반영되었습니다. 새 배정은 적용되지 않았습니다.',
  },
  eventList: {
    created: '행사 정보가 등록되었습니다.',
    updated: '행사 정보가 수정되었습니다.',
    deleted: '행사가 삭제되었습니다.',
    canceled: '행사가 취소되었습니다.',
    deleteConfirm: '행사를 삭제하시겠습니까?',
    cancelConfirm:
      '취소로 변경 시, 행사관리 앱에도 미노출되며\n 복구가 불가합니다. 취소하시겠습니까?',
    periodChangeDeleteTitle: '삭제된 일정은 복구할 수 없습니다.',
    periodChangeDeleteConfirm:
      '행사 기간을 변경하면 기간 밖에 포함된 일정은 자동으로\n삭제됩니다. 계속 진행하시겠습니까?',
  },
  room: {
    deleted: '선택한 객실이 삭제되었습니다.',
    deleteSelectEmpty: '삭제할 객실을 선택해 주세요.',
    deleteConfirmTitle: '선택한 객실을 삭제하시겠습니까?',
    deleteAssignedTitle: '해당 객실에 이미 배정된 인원이 있습니다.',
    deleteAssignedConfirm:
      '해당 객실을 삭제할 경우 배정된 인원은\n미배정 인원으로 변경됩니다. 삭제하시겠습니까?',
    reRegisterTitle: '해당 일정의 객실정보를 재등록하시겠습니까?',
    reRegisterDescription: '기존 정보는 삭제됩니다.',
    manualAssigned: '객실 수동 배정이 완료되었습니다.',
    manualAssignFailedTitle: '객실 수동 배정에 실패했습니다.',
    manualAssignConfirmTitle: '선택한 객실로 배정하시겠습니까?',
    manualAssignGenderMixedTitle:
      '선택한 객실에는 다른 성별의 인원이 포함되어있습니다.\n수동 배정을 진행하시겠습니까?',
    manualAssignReassignTitle:
      '배정완료가 된 참가자가 있습니다.\n변경 시 참가자에게 변경안내가 발송됩니다.\n변경하시겠습니까?',
    cancelAssigned: '배정 취소가 완료되었습니다.',
    cancelAssignEmpty: '객실이 배정되지 않은 인원입니다.',
    manualAssignSelectEmpty: '객실에 배정할 인원을 선택해 주세요.',
  },
  member: {
    participantInvited: '참가자 초대가 완료되었습니다.',
    participantBulkInvited: (count: number) => `참가자 초대가 완료되었습니다. 총 ${count}건`,
    bulkStatusChanged: '참가 상태 변경이 완료되었습니다.',
    bulkRoleChanged: '행사 권한 변경이 완료되었습니다.',
    bulkUniformChanged: '단체복이 변경되었습니다.',
    bulkStatusNoChange: '변경할 참가 상태가 기존 참가 상태와 동일합니다.',
    bulkRoleNoChange: '변경할 행사 권한이 기존 행사 권한과 동일합니다.',
    bulkStatusChangeConfirm: (label: string) =>
      `선택한 구성원 중\n변경 가능한 구성원의 참가 상태만 변경합니다.\n#${label}(으)로 변경하시겠습니까?`,
    bulkRoleChangeConfirm: (label: string) =>
      `선택한 구성원 중\n변경 가능한 구성원의 행사 권한만 변경합니다.\n${label}(으)로 변경하시겠습니까?`,
    uniformSettingRegistered: '단체복 설정이 등록되었습니다.',
    uniformConflictWarning: (count: number) =>
      `단체복이 등록되었으나 ${count}명에게 충돌이 발생했습니다.`,
    uniformDiscardConfirm: '입력 중인 정보가 저장되지 않습니다.\n등록을 취소하시겠습니까?',
  },
  group: {
    invited: '구성원 초대가 완료되었습니다.',
    roleRequired: '조직 권한을 선택해 주세요.',
    nameRequired: '조직명을 입력해 주세요.',
    memberUpdated: '수정되었습니다.',
    delegateConfirm: '선택한 구성원으로\n대표 관리자를 변경하시겠습니까?',
    delegated: '대표 관리자가 변경되었습니다.',
    processLeaveConfirm: '선택한 구성원을 조직에서 탈퇴시키겠습니까?',
    leaveProcessed: '탈퇴 처리되었습니다.',
    cancelLeaveConfirm: '선택한 구성원의 탈퇴 신청을 철회하시겠습니까?',
    leaveCanceled: '탈퇴 신청이 철회되었습니다.',
    reinviteConfirm: '선택한 구성원에게 초대메일을 재발송 하시겠습니까?',
    reinvited: '초대 알림톡이 재발송되었습니다.',
    cancelInviteConfirm: '선택한 구성원의 초대를 철회하시겠습니까?',
    inviteCanceled: '초대가 철회되었습니다.',
  },
  orgnz: {
    deleted: '조직이 삭제되었습니다.',
    deleteConfirm: '선택한 조직과 함께 하위 조직도 함께 삭제됩니다. 삭제하시겠습니까?',
    deleteBlockedHasMembers:
      '구성원이 포함된 조직은 삭제가 불가합니다. 구성원의 조직을 이동 후 삭제해 주세요.',
    moveConfirm: '선택한 조직으로 이동하겠습니까? ',
    moveSameOrgnz: '동일한 조직으로 이동할 수 없습니다.',
    moved: '조직 이동이 완료되었습니다.',
    nameEditDiscardConfirm: '수정하신 내용이 저장되지 않습니다. 취소하시겠습니까?',
    nameUpdated: '조직명이 수정되었습니다.',
    excelRegistered: (count: number) => `조직 ${count}건이 등록되었습니다.`,
  },
  hrCode: {
    saved: '변경사항이 저장되었습니다.',
    discardConfirm: '수정한 정보가 저장되지 않습니다. 수정을 취소하시겠습니까?',
  },
  /** auth 도메인 (login 초대 · signup · find · terms-reagree 공유) */
  auth: {
    inviteInfoInvalid: '초대 정보가 올바르지 않습니다.',
    inviteAcceptResponseInvalid: '초대 수락 응답이 올바르지 않습니다.',
    inviteAccepted: (nameLabel: string) => `${nameLabel}의\n초대를 수락하였습니다.`,
    inviteDeclined: (nameLabel: string) => `${nameLabel}의\n초대를 거절하였습니다.`,
    mobileAuthRequired: '휴대전화 인증을 완료해 주세요.',
    termsLoadFailed: '약관 정보를 불러오지 못했습니다. 잠시 후 다시 시도해 주세요.',
    businessInfoRequired: '사업자 정보를 먼저 입력해 주세요.',
    authKeyMissing: '인증키가 없습니다. 휴대전화 인증을 다시 진행해 주세요.',
    allTermsRequired: '필수 약관에 모두 동의해 주세요.',
    selectTermsToAgree: '동의할 약관을 선택해 주세요.',
  },
  masking: {
    refreshed: '열람 시간이 연장되었습니다.',
    smsAuthRequired: 'SMS 인증을 완료해 주세요.',
    reasonRequired: '열람 사유를 선택해 주세요.',
    unlocked: '마스킹이 해제되었습니다.',
    hidden: '개인정보 숨기기가 활성화되었습니다.',
  },
  account: {
    authExpired: '인증 정보가 만료되었습니다. 비밀번호 찾기를 다시 진행해 주세요.',
    passwordReset: '비밀번호 변경이 완료되었습니다. 다시 로그인해 주세요.',
  },
  client: {
    updated: '회사 정보가 수정되었습니다.',
  },
} as const
