import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'
import { insertClient } from '@repo/api/signup'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import type { SignupRequest } from '@/entities/auth/types'
import { SIGNUP_TERMS_QUERY_KEY } from '@/entities/terms/useGetSignupTermsList'
import { useAlert } from '@/shared/hooks/useAlert'
import { SIGNUP_COMPLETED_KEY } from '@/shared/lib/auth/storage'

import { useSignupStore } from '../signupStore'

/**
 * 회원가입 Hook
 * COMPONENT-GUIDE: API 에러는 model 훅에서 처리. onError 콜백 대신 try/catch wrapper 패턴 사용.
 * 성공 시 signupStore 초기화도 model에서 담당 (실패 시 스토어 유지 → 사용자 재시도 가능)
 */
export const useSignup = () => {
  const navigate = useNavigate()
  const { alert } = useAlert()
  const resetSignupStore = useSignupStore((s) => s.reset)
  const queryClient = useQueryClient()

  const mutation = useMutation({
    meta: { silent: true },
    mutationFn: (data: SignupRequest) =>
      insertClient({
        bizAuthKey: data.bizAuthKey,
        mobileAuthKey: data.mobileAuthKey,
        clientName: data.clientName,
        clientNameEnglish: data.clientNameEnglish,
        representativeTelephoneNumber: data.representativeTelephoneNumber,
        zipCode: data.zipCode,
        address: data.address,
        addressDetail: data.addressDetail,
        userName: data.userName,
        email: data.email,
        gender: data.gender,
        birthDate: data.birthDate,
        password: data.password,
        termsAgreeList: data.termsAgreeList,
      }),
  })

  const { mutateAsync } = mutation

  const signup = useCallback(
    async (data: SignupRequest) => {
      try {
        await mutateAsync(data)

        if (typeof window !== 'undefined') {
          sessionStorage.setItem(SIGNUP_COMPLETED_KEY, 'true')
        }

        // 가입 응답(ClientSignupResponseV1)에 userRole 없음 — dev 실측·OAS 정합 확인(2026-06-12).
        // 결과 화면 variant 는 가입 유형으로 결정한다.
        const variant = data.signupVariant === 'service' ? 'O' : 'U'

        navigate({ to: '/auth/result/$variant', params: { variant }, replace: true })
        // 가입 완료 후 스토어 초기화 (실패 시에는 이전 입력값 유지)
        resetSignupStore()
      } catch (err: unknown) {
        const { code, message } = parseApiError(err)
        // TERMS_VERSION_MISMATCH: 약관 버전 불일치 — 캐시 무효화 후 안내 (사용자가 약관 재확인 후 재시도)
        if (code === BIZ_ERROR_CODES.TERMS_VERSION_MISMATCH) {
          // 캐시 무효화(동작)는 유지, 문구는 서버 message 그대로(FE 폴백 없음)
          queryClient.invalidateQueries({ queryKey: SIGNUP_TERMS_QUERY_KEY })
          if (message) await alert.error(message)
          return
        }
        if (message) await alert.error(message)
      }
    },
    [mutateAsync, navigate, alert, resetSignupStore, queryClient]
  )

  return { ...mutation, signup }
}
