/**
 * features/group - 구성원·그룹 관련 상수
 */

/** 개별초대 팝업 내 탭 (개별/일괄) */
export const INVITE_MENU_TABS = [
  { value: 'individual', label: '개별초대' },
  { value: 'package', label: '일괄초대' },
] as const

/** 개별초대 조직·행사 진행상태 → 동일 폴더 `useOrgnzOptions`, `entities/event/useEventStatusCheckbox` */
