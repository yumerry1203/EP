import { login as loginApi } from '@repo/api/auth'
import { insertSignup } from '@repo/api/invite'
import { AUTH_TYPE_SIGNUP, insertSmsAuth, updateSmsAuthVerify } from '@repo/api/mobile-auth'
import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'

import { getApiErrorMessage } from '@/shared/config/api'
import { applyAppLoginStepResult } from '@/shared/lib/applyAppLoginStepResult'
import { haptic } from '@/shared/lib/haptic'
import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

import { buildLoginDeviceInfo } from '../login/buildLoginDeviceInfo'
import { useSignupStore } from '../signupStore'
import type { Step3Data } from '../types'

/**
 * 회원가입 SMS 발송 뮤테이션
 * api: POST /app/v1/mobileAuth/insertSmsAuth (authType=SU)
 * @returns authKey (step 4 인증번호 검증 시 필요)
 */
export const useSendSms = () => {
  return useMutation({
    mutationFn: async (data: Step3Data) => {
      const result = await insertSmsAuth({
        phoneNumber: data.phoneNumber,
        authType: AUTH_TYPE_SIGNUP,
      })
      return result.authKey
    },
    onSuccess: () => {
      haptic.success()
    },
  })
}

/**
 * 회원가입 SMS 인증번호 검증 뮤테이션
 * api: POST /app/v1/mobileAuth/updateSmsAuthVerify (authType=SU)
 *
 * 반환: `verified` (boolean)
 *  - `true`  → mobileAuthKey 저장 완료. 호출부는 다음 화면으로 진행.
 *  - `false` → 인증번호 불일치. 호출부에서 input inline 에러 표시.
 *
 * API 실패(네트워크·5xx 등) toast 는 전역 MutationCache.onError 가 서버 message 그대로 표시(FE 폴백 없음).
 */
export const useVerifySmsForSignup = () => {
  return useMutation({
    mutationFn: async (params: { authKey: string; authCode: string }) => {
      const result = await updateSmsAuthVerify(params.authKey, params.authCode, AUTH_TYPE_SIGNUP)
      if (result.verified) {
        useSignupStore.getState().setMobileAuthKey(params.authKey)
      }
      return result.verified
    },
  })
}

/**
 * 초대 신규 회원가입 뮤테이션
 * api: POST /app/v1/invite/insertSignup
 *
 * 앱 진입은 완료 화면의 [시작하기]에서 `usePostSignupLogin` 으로 처리한다.
 *
 * @see /invite/{clientNameEnglish}?email= 딥링크 → useGetInviteInfo 가 store 를 채운다.
 */
export const useSignUp = () => {
  return useMutation({
    mutationFn: async (password: string) => {
      const {
        inviteUserNo,
        inviteUserName,
        inviteToken,
        finalUserName,
        gender,
        birthDate,
        mobileAuthKey,
        termsAgreeList,
      } = useSignupStore.getState()

      const userName = finalUserName ?? inviteUserName
      const canCallApi =
        !!inviteUserNo &&
        !!inviteToken &&
        !!mobileAuthKey &&
        !!gender &&
        !!birthDate &&
        !!userName &&
        termsAgreeList.length > 0

      if (!canCallApi) {
        useToastStore.getState().warning(MSG.signup.insufficientInfo)
        router.navigate(toHref('/(auth)/login'))
        throw new Error('MISSING_SIGNUP_DATA')
      }

      await insertSignup({
        userInviteNo: inviteUserNo,
        inviteToken,
        userName,
        mobileAuthKey,
        password,
        gender,
        birthDate,
        termsAgreeList,
      })
    },
    onSuccess: () => {
      haptic.success()
    },
    // 특수 분기(MISSING_SIGNUP_DATA 무표시) 자체 처리 — 전역 opt-out 필수.
    // silent 없으면 전역 MutationCache.onError 가 한 번 더 toast(이중 표시).
    meta: { silent: true },
    onError: (error) => {
      if (error instanceof Error && error.message === 'MISSING_SIGNUP_DATA') return
      haptic.error()
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().error(message)
    },
  })
}

/**
 * 가입 완료 후 자동 로그인 뮤테이션 (가입 완료 화면 [시작하기])
 * api: POST /app/v1/login → applyAppLoginStepResult 가 서버 stepNo 로 화면 분기
 *
 * inviteEmail + 입력한 password 로 로그인해 로그인 화면을 거치지 않고 앱에 바로 진입한다.
 * 자동 로그인 실패 시 가입 자체는 완료되었으므로 로그인 화면으로 안내한다.
 */
export const usePostSignupLogin = () => {
  return useMutation({
    mutationFn: async (password: string) => {
      const { inviteEmail } = useSignupStore.getState()
      if (!inviteEmail) throw new Error('MISSING_SIGNUP_EMAIL')

      const deviceInfo = await buildLoginDeviceInfo()
      const result = await loginApi(inviteEmail, password, { deviceInfo })
      // persistTokens=false: 가입 화면엔 '자동 로그인(토큰 영구보관)' 체크박스가 없어 세션 모드로 둔다.
      // (= 토큰 보관 정책일 뿐, '앱으로 바로 진입'하는 동작 자체와는 별개)
      await applyAppLoginStepResult(result, {
        persistTokens: false,
        successMessage: '회원가입이 완료되었습니다.',
      })
      useSignupStore.getState().clearInviteData()
    },
    // warning 레벨 + clearInviteData + 로그인 화면 안내 — 특수 분기 자체 처리(전역 opt-out)
    meta: { silent: true },
    onError: (error) => {
      // 가입 자체는 완료. 자동 로그인 실패는 서버 message 그대로 노출(무폴백) 후 로그인 화면으로 안내.
      haptic.error()
      useSignupStore.getState().clearInviteData()
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().warning(message)
      router.navigate(toHref('/(auth)/login'))
    },
  })
}
