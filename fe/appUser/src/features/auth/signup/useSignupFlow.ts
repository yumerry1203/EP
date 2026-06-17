import { useEffect, useRef } from 'react'

import { signupStep3Schema } from '../validation'

interface UseSignupFlowProps {
  step: number
  phoneNumber: string
  setTermsOpen: (open: boolean) => void
}

/**
 * 회원가입 스텝 플로우 훅
 * - step 3에서 전화번호가 유효해지는 순간 약관 팝업을 자동 오픈
 * - 재입력 시 중복 오픈 방지 (phoneValidPrevRef)
 */
export const useSignupFlow = ({
  step,
  phoneNumber,
  setTermsOpen,
}: UseSignupFlowProps) => {
  const phoneValidPrevRef = useRef(false)

  useEffect(() => {
    // 휴대전화번호는 step 4 (생년월일 단계 추가로 인해 이전 step 3 → 4 로 이동)
    if (step !== 4) return

    const result = signupStep3Schema.safeParse({ phoneNumber })
    const valid = result.success && !!phoneNumber

    if (valid && !phoneValidPrevRef.current) {
      phoneValidPrevRef.current = true
      setTermsOpen(true)
    }

    if (!valid) {
      phoneValidPrevRef.current = false
    }
  }, [step, phoneNumber, setTermsOpen])
}
