/**
 * MemberList 그리드 변환 유틸
 * FSD: 순수 함수·상수만 포함 (side-effect 없음)
 */
import type { MemberItem } from '@repo/api/member'

export type MemberPermissionAction = '탈퇴' | '재초대' | '초대철회' | '탈퇴신청철회' | '정보수정'

/**
 * 버튼별 너비(px): text-body-8(12px) + px-3(×2) + border(×2)
 * 한글 1글자 ≈ 13px 기준
 */
const PERMISSION_BUTTON_WIDTH: Record<MemberPermissionAction, number> = {
  탈퇴: 55, // 2글자
  재초대: 65, // 3글자
  초대철회: 80, // 4글자
  탈퇴신청철회: 105, // 6글자
  정보수정: 80, // 4글자
}

/** 한 행의 permissions 배열로 셀 필요 너비 계산 (gap-2 + 셀 좌우 패딩 포함) */
export const calcPermissionsWidth = (permissions: MemberPermissionAction[]): number => {
  if (!permissions.length) return 150
  const btnSum = permissions.reduce((sum, p) => sum + PERMISSION_BUTTON_WIDTH[p], 0)
  const gaps = (permissions.length - 1) * 4 // gap-2
  const cellPadding = 26 // px-[13px] × 2
  return btnSum + gaps + cellPadding
}

/**
 * getUserList 검색어 → 요청 본문 `userCode`.
 * 그리드에는 `userClientNo`(숫자)만 보이므로, 숫자만 입력 시 `S0` 접두를 붙인다.
 * 이미 `S0…` 형태면 대소문자만 정규화한다.
 */
export const buildUserCodeSearchParam = (keyword: string): string => {
  const kw = keyword.trim()
  if (!kw) return kw
  if (/^s0/i.test(kw)) return `S0${kw.slice(2)}`
  if (/^\d+$/.test(kw)) return `S0${kw}`
  return kw
}

/**
 * 그리드 행 기능 버튼 목록 계산 (노출 순서 = 배열 순서)
 *
 * - 탈퇴: 활성(A), 탈퇴신청(LR)
 * - 재초대: 가입대기(P), 초대만료(E), 초대철회완료(IC), 초대거절(R), 탈퇴완료(L)
 * - 초대철회: 가입대기(P) + inviteDate 있음
 * - 탈퇴신청철회: 탈퇴신청(LR)
 * - 정보수정: 전체 행
 * ※ 대표권한위임은 툴바 팝업으로 이관 (그리드 행 버튼에서 제거)
 */
export const resolveMemberRowActions = (m: MemberItem): MemberPermissionAction[] => {
  const status = m.membershipStatus
  const actions: MemberPermissionAction[] = []

  if (status === 'A' || status === 'LR') actions.push('탈퇴')
  if (status === 'P' || status === 'E' || status === 'IC' || status === 'R' || status === 'L') {
    actions.push('재초대')
  }
  if (status === 'P' && m.inviteDate != null) actions.push('초대철회')
  if (status === 'LR') actions.push('탈퇴신청철회')
  actions.push('정보수정')

  return actions
}

/** 「상태」 컬럼 표시 문자열 — 가입대기(P)는 라벨 + 남은 일수(D-n) */
export const formatMembershipStatusDisplay = (
  m: MemberItem,
  statusLabelMap: Record<string, string>
): string => {
  const base = statusLabelMap[m.membershipStatus] ?? ''
  return m.membershipStatus === 'P' && m.daysUntilExpire != null
    ? `${base} (D-${m.daysUntilExpire})`
    : base
}
