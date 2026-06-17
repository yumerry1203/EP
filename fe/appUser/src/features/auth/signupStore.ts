import { create } from 'zustand'

/**
 * 초대 인증 후 회원가입 플로우에 전달할 데이터
 */
export interface InviteData {
  email: string
  /** 초대자가 등록한 구성원 이름 (가입 시 수정 가능) */
  userName: string
  /** 초대 식별자 — 딥링크·초대 플로우에서 세팅 */
  userInviteNo?: number
  /** 회사 영문명 — `getInviteInfo`·딥링크에 사용 */
  clientNameEnglish?: string
}

/** 약관 동의 항목 (insertInviteSignup 의 termsAgreeList 형식, 서버 스펙: {termsNo, version}) */
export interface SignupTermsAgreeItem {
  termsNo: number
  version: string
}

interface SignupState {
  // ─── 초대 ───────────────────────────────
  inviteEmail: string | null
  inviteUserName: string | null
  /** @repo/api/invite 의 userInviteNo (insertInviteSignup 호출에 필요) */
  inviteUserNo: number | null
  /** getInviteInfo 응답에서 받은 inviteToken (insertInviteSignup 호출에 필요) */
  inviteToken: string | null
  /** 회사 영문명 — 딥링크에서 전달, getInviteInfo 호출에 필요 */
  clientNameEnglish: string | null
  // ─── 회원가입 폼 데이터 (insertInviteSignup pre-fill) ───
  /** 사용자가 폼에서 수정/확정한 이름 (StepName 결과) */
  finalUserName: string | null
  /** StepGender 결과 */
  gender: 'M' | 'F' | null
  /** 생년월일 YYYYMMDD — insertInviteSignup 필수 (SignUpPage StepBirthDate) */
  birthDate: string | null
  /** SMS 인증 결과 (StepAuth → updateSmsAuthVerify) */
  mobileAuthKey: string | null
  /** SignUpTermsPopup 결과 */
  termsAgreeList: SignupTermsAgreeItem[]
  // ─── setters ───
  setInviteData: (data: InviteData) => void
  setInviteUserNo: (no: number) => void
  setInviteToken: (token: string) => void
  setClientNameEnglish: (name: string) => void
  setFinalUserName: (name: string) => void
  setGender: (gender: 'M' | 'F') => void
  setBirthDate: (date: string) => void
  setMobileAuthKey: (key: string) => void
  setTermsAgreeList: (list: SignupTermsAgreeItem[]) => void
  clearInviteData: () => void
}

export const useSignupStore = create<SignupState>((set) => ({
  inviteEmail: null,
  inviteUserName: null,
  inviteUserNo: null,
  inviteToken: null,
  clientNameEnglish: null,
  finalUserName: null,
  gender: null,
  birthDate: null,
  mobileAuthKey: null,
  termsAgreeList: [],
  setInviteData: (data) =>
    set((state) => ({
      inviteEmail: data.email,
      inviteUserName: data.userName,
      inviteUserNo: data.userInviteNo ?? state.inviteUserNo,
      clientNameEnglish: data.clientNameEnglish ?? state.clientNameEnglish,
    })),
  setInviteUserNo: (no) => set({ inviteUserNo: no }),
  setInviteToken: (token) => set({ inviteToken: token }),
  setClientNameEnglish: (name) => set({ clientNameEnglish: name }),
  setFinalUserName: (name) => set({ finalUserName: name }),
  setGender: (gender) => set({ gender }),
  setBirthDate: (date) => set({ birthDate: date }),
  setMobileAuthKey: (key) => set({ mobileAuthKey: key }),
  setTermsAgreeList: (list) => set({ termsAgreeList: list }),
  clearInviteData: () =>
    set({
      inviteEmail: null,
      inviteUserName: null,
      inviteUserNo: null,
      inviteToken: null,
      clientNameEnglish: null,
      finalUserName: null,
      gender: null,
      birthDate: null,
      mobileAuthKey: null,
      termsAgreeList: [],
    }),
}))
