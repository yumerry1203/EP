import type { InviteInfoResponse } from '@repo/api/invite'
import { create } from 'zustand'
import { persist } from 'zustand/middleware'

import type { SignupVariant } from '@/entities/auth/types'

/**
 * 회원가입 폼 상태 관리
 * 여러 단계의 회원가입 폼 데이터를 임시 저장
 * 초대 정보는 localStorage에 저장하여 새로고침 후에도 유지
 */
interface BusinessInfo {
  /** verifyBizAuth 응답 인증 키 (insClient 필수) */
  bizAuthKey?: string
  bizRegNo?: string
  companyName?: string
  /** 영문 회사명 (소문자 영문만, 1~200자) */
  clientNameEnglish?: string
  repName?: string
  startDate?: string // YYYYMMDD
  representativeTelephoneNumber?: string
  zipCode?: string
  address?: string
  addressDetail?: string
}

interface SignupStoreState {
  // 사업자 정보 (서비스 신청 플로우)
  businessInfo: BusinessInfo | null

  // 초대 정보 (초대 수락 플로우) — getInviteInfo 응답
  inviteInfo: InviteInfoResponse | null

  // 초대 폼 입력값 — 회사 영문명은 응답에 포함되지 않아 별도 보관 (재진입 시 복원)
  inviteClientNameEnglish: string | null

  /** 어디서 넘어왔는지: 서비스 신청 → OWNER, 초대 수락 → 초대 시 지정한 역할(ORGNZ_ROLE codeId) */
  signupVariant: SignupVariant | null

  // 사업자 정보 저장
  setBusinessInfo: (info: BusinessInfo) => void

  // 초대 정보 저장 (getInviteInfo 성공 시)
  setInviteInfo: (info: InviteInfoResponse) => void

  // 초대 폼의 회사 영문명 보관
  setInviteClientNameEnglish: (clientNameEnglish: string) => void

  // 회원가입 경로 저장 (서비스 신청 / 초대 수락)
  setSignupVariant: (variant: SignupVariant) => void

  // 초기화 (회원가입 완료 후, 또는 선택 변경 시)
  reset: () => void
}

const STORAGE_KEY = 'signup-store'

export const useSignupStore = create<SignupStoreState>()(
  persist(
    (set) => ({
      businessInfo: null,
      inviteInfo: null,
      inviteClientNameEnglish: null,
      signupVariant: null,

      setBusinessInfo: (info) => set({ businessInfo: info }),
      setInviteInfo: (info) => set({ inviteInfo: info }),
      setInviteClientNameEnglish: (clientNameEnglish) => set({ inviteClientNameEnglish: clientNameEnglish }),
      setSignupVariant: (variant) => set({ signupVariant: variant }),

      reset: () => {
        set({
          businessInfo: null,
          inviteInfo: null,
          inviteClientNameEnglish: null,
          signupVariant: null,
        })
        if (typeof window !== 'undefined') {
          localStorage.removeItem(STORAGE_KEY)
        }
      },
    }),
    {
      name: STORAGE_KEY,
      partialize: (state) => ({
        businessInfo: state.businessInfo,
        inviteInfo: state.inviteInfo,
        inviteClientNameEnglish: state.inviteClientNameEnglish,
        signupVariant: state.signupVariant,
      }),
    }
  )
)
