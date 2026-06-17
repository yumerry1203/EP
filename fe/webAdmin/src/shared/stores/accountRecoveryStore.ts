import type { EmailInfo } from '@repo/api/account'
import { create } from 'zustand'
interface AccountRecoveryState {
  foundEmails: EmailInfo[]
  setFoundEmails: (emails: EmailInfo[]) => void
  /** 비밀번호 재설정: FindPw 인증 후 이메일·authKey 저장, ResetPw에서 사용 */
  resetPwEmail: string | null
  resetPwAuthKey: string | null
  setResetPwContext: (email: string, authKey: string) => void
  clear: () => void
}

/**
 * 아이디/비밀번호 찾기용 계정 복구 상태 저장소
 * - 아이디 찾기: 결과(이메일 + regAt) 목록을 SelectId 화면에 표시. 동일 이메일이 여러 regAt로 올 수 있어 객체로 보관(인덱스로 식별).
 *   서버 응답 email은 마스킹(@Masking(EMAIL), 예: ad***@fingate.kr)이라 다음 화면(로그인·find-pw)에 자동입력하지 않는다
 * - 비밀번호 찾기: 인증 후 이메일·authKey를 ResetPw와 공유
 * - features/auth, features/account 양쪽에서 사용 → shared/stores에 위치
 */
export const useAccountRecoveryStore = create<AccountRecoveryState>((set) => ({
  foundEmails: [],
  resetPwEmail: null,
  resetPwAuthKey: null,
  setFoundEmails: (emails) => set({ foundEmails: emails }),
  setResetPwContext: (email, authKey) => set({ resetPwEmail: email, resetPwAuthKey: authKey }),
  clear: () =>
    set({
      foundEmails: [],
      resetPwEmail: null,
      resetPwAuthKey: null,
    }),
}))
