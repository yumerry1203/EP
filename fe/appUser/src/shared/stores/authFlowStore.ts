import type { EmailInfo } from '@repo/api/account'
import type { LoginClientItem } from '@repo/api/auth'
import type { TermsReagreeItem } from '@repo/api/terms'
import { create } from 'zustand'

/**
 * 인증 플로우 임시 상태 저장소
 * - 아이디 찾기, 비밀번호 찾기 등 다단계 플로우에서 authKey·결과 공유
 * - 앱 재시작 시 초기화 (persisted 불필요)
 */
interface AuthFlowState {
  /** 아이디 찾기 결과 */
  foundEmailList: EmailInfo[]
  setFoundEmailList: (list: EmailInfo[]) => void
  clearFoundEmailList: () => void

  /** 비밀번호 재설정용 데이터 (비밀번호 찾기 인증 완료 후) */
  resetPwAuthKey: string | null
  resetPwEmail: string | null
  setResetPwData: (authKey: string, email: string) => void
  clearResetPwData: () => void

  /** CLIENT_SELECT 시 임시 토큰 + 조직 목록 */
  tempToken: string | null
  clientSelectList: ClientSelectItem[]
  setClientSelect: (tempToken: string, clientList: ClientSelectItem[]) => void
  clearClientSelect: () => void

  /**
   * 약관 재동의 대상 목록 — 로그인/조직선택/초대수락 응답의 `stepData.reagreeTermsList`
   * `termsReagreeRequired === true` 인 경우에만 set 되며, terms-reagree 화면이 소비.
   * @todo 디자인·기획 confirm 후 persist 여부 검토 (현재 인메모리 — 앱 재시작 시 다시 로그인 응답으로 채워짐)
   */
  pendingReagreeTermsList: TermsReagreeItem[] | null
  setPendingReagreeTermsList: (list: TermsReagreeItem[] | null) => void
}

/**
 * 조직 선택 화면에서 사용하는 조직 항목.
 * - 가입 조직 (바로가기로 진입): `inviteStatus === 'A'`, 또는 이미 활성 구성원(`membershipStatus === 'A'`)
 * - 초대된 조직 (수락/거절 필요, `userInviteNo`·`tokenExpireDate` 동반):
 *   `inviteStatus === 'W'` 이면서 아직 가입(`membershipStatus !== 'A'`)되지 않은 경우만
 *   (분류 기준: `select-org/lib/clientSelect.ts` `isInvitedClientSelectItem`)
 *
 * 서버 PK 는 `userClientNo` (tb_user_client) — React `key` 도 동일하게 사용.
 */
export interface ClientSelectItem {
  /** 회사 구성원 식별자 (서버 tb_user_client PK) — React key·dedupe 용 */
  userClientNo: number
  clientNo: number
  clientCode: string
  clientName: string
  userRole: string
  userRoleName: string
  orgnzName: string
  /** A: 가입완료 / W: 초대대기 — 다른 값(R/E 등)은 서버에서 제외 가정. JSDoc 만 좁히고 타입은 string 유지(예외값 안전) */
  inviteStatus: string
  /** A: 활성 / P: 가입대기 / R: 거절 / E: 만료 등 */
  membershipStatus?: string
  /** 초대 건만 — 수락·거절 API 호출에 필요 */
  userInviteNo?: number | null
  /** 초대 건만 — 초대 토큰 만료일 (YYYYMMDD) */
  tokenExpireDate?: string | null
}

/**
 * 서버 `LoginClientItem` 응답을 store 타입 `ClientSelectItem` 으로 매핑.
 * `apply{App,Web}LoginStepResult` 양쪽에서 동일하게 사용 (중복 정의 방지).
 */
export const toClientSelectItem = (client: LoginClientItem): ClientSelectItem => ({
  userClientNo: client.userClientNo,
  clientNo: client.clientNo,
  clientCode: client.clientCode,
  clientName: client.clientName,
  userRole: client.userRole,
  userRoleName: client.userRoleName,
  orgnzName: client.orgnzName,
  inviteStatus: client.inviteStatus,
  membershipStatus: client.membershipStatus,
  userInviteNo: client.userInviteNo,
  tokenExpireDate: client.tokenExpireDate,
})

export const useAuthFlowStore = create<AuthFlowState>((set) => ({
  foundEmailList: [],
  setFoundEmailList: (list) => set({ foundEmailList: list }),
  clearFoundEmailList: () => set({ foundEmailList: [] }),

  resetPwAuthKey: null,
  resetPwEmail: null,
  setResetPwData: (authKey, email) => set({ resetPwAuthKey: authKey, resetPwEmail: email }),
  clearResetPwData: () => set({ resetPwAuthKey: null, resetPwEmail: null }),

  tempToken: null,
  clientSelectList: [],
  setClientSelect: (tempToken, clientList) =>
    set({ tempToken, clientSelectList: clientList }),
  clearClientSelect: () => set({ tempToken: null, clientSelectList: [] }),

  pendingReagreeTermsList: null,
  setPendingReagreeTermsList: (list) => set({ pendingReagreeTermsList: list }),
}))
