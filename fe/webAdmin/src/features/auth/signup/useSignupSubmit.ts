import { useCallback } from 'react'

import type { TermsAgreeItem } from '@/entities/auth/types'
import type { SignupRequest } from '@/entities/auth/types'
import { env } from '@/shared/config/env'
import { useAlert } from '@/shared/hooks/useAlert'
import { MSG } from '@/shared/messages/ko'

import { useSignupStore } from '../signupStore'
import { useInviteSignup } from './useInviteSignup'
import { useSignup } from './useSignup'

/**
 * 회원가입 폼 제출 로직 Hook
 * - dev authKey 자동생성, PROD 인증 검증, 약관 조합, signupData 조립을 UI에서 분리
 * - 초대 플로우(inviteInfo 존재)면 insertInviteSignup, 아니면 insertClient 호출
 * COMPONENT-GUIDE: 비즈니스 로직은 model 훅에서 처리
 */
export const useSignupSubmit = () => {
  const signupMutation = useSignup()
  const inviteSignupMutation = useInviteSignup()
  const businessInfo = useSignupStore((s) => s.businessInfo)
  const inviteInfo = useSignupStore((s) => s.inviteInfo)
  const signupVariant = useSignupStore((s) => s.signupVariant)
  const { alert } = useAlert()

  const submit = useCallback(
    async (formData: {
      phoneNumber: string
      userName: string
      email: string
      password: string
      gender: 'M' | 'F'
      /** 생년월일 (YYYYMMDD) */
      birthDate: string
      termsAgreeList: TermsAgreeItem[]
      authKey: string | null
      mobileVerified: boolean
    }) => {
      // dev 모드: authKey 없으면 자동 생성
      let finalAuthKey = formData.authKey
      if (!finalAuthKey && env.DEV) {
        finalAuthKey = `AUTH_KEY_${Date.now()}`
      }

      // PROD: authKey + 인증 완료 필수
      if (env.PROD) {
        if (!finalAuthKey) {
          await alert.error(MSG.auth.mobileAuthRequired)
          return
        }
        if (!formData.mobileVerified) {
          await alert.error(MSG.auth.mobileAuthRequired)
          return
        }
      }

      // mobileAuthKey 는 필수 — DEV 자동생성·PROD 인증 가드 이후에도 비정상 env 방어 겸
      // finalAuthKey 를 string 으로 narrowing (빈문자열 `?? ''` 폴백 전송 차단)
      if (!finalAuthKey) {
        await alert.error(MSG.auth.mobileAuthRequired)
        return
      }

      if (formData.termsAgreeList.length === 0) {
        await alert.error(MSG.auth.termsLoadFailed)
        return
      }

      // 초대 플로우: insertInviteSignup
      if (inviteInfo) {
        await inviteSignupMutation.signup({
          userInviteNo: inviteInfo.userInviteNo,
          userName: formData.userName,
          mobileAuthKey: finalAuthKey,
          password: formData.password,
          gender: formData.gender,
          birthDate: formData.birthDate,
          termsAgreeList: formData.termsAgreeList,
          inviteToken: inviteInfo.inviteToken,
        })
        return
      }

      // 서비스 신청 플로우: insertClient
      // store null guard (CLAUDE.md mutation 패턴: ?? '' 빈 문자열 폴백 대신 early-return).
      // businessInfo 자체가 null 이면 차단; 개별 필드 ?? '' 는 BusinessInfo 필드가 optional 이라 유지.
      if (!businessInfo) {
        await alert.error(MSG.auth.businessInfoRequired)
        return
      }
      const variant = signupVariant ?? 'service'
      const signupData: SignupRequest = {
        bizAuthKey: businessInfo.bizAuthKey ?? '',
        mobileAuthKey: finalAuthKey,
        signupVariant: variant,
        clientName: businessInfo.companyName ?? '',
        clientNameEnglish: businessInfo.clientNameEnglish ?? '',
        representativeTelephoneNumber: businessInfo.representativeTelephoneNumber ?? '',
        zipCode: businessInfo.zipCode ?? '',
        address: businessInfo.address ?? '',
        addressDetail: businessInfo.addressDetail,
        userName: formData.userName,
        email: formData.email,
        gender: formData.gender,
        birthDate: formData.birthDate,
        password: formData.password,
        termsAgreeList: formData.termsAgreeList,
      }

      await signupMutation.signup(signupData)
    },
    [signupMutation, inviteSignupMutation, businessInfo, inviteInfo, signupVariant, alert]
  )

  return {
    submit,
    isPending: signupMutation.isPending || inviteSignupMutation.isPending,
  }
}
