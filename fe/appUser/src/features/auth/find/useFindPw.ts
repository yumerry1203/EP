import { AUTH_TYPE_FIND_PW, insertSmsAuth, updateSmsAuthVerify } from '@repo/api/mobile-auth'
import { useMutation } from '@tanstack/react-query'

import { BIZ_ERROR_CODES, getApiErrorMessage, parseApiError } from '@/shared/config/api'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 비밀번호 찾기 SMS 발송 뮤테이션
 * api: POST /app/v1/mobileAuth/insertSmsAuth (authType=FP)
 * - 이메일 + 휴대전화번호로 계정 존재 여부 확인 후 SMS 발송
 * @returns authKey
 */
export const useSendSmsForFindPw = () => {
  return useMutation({
    mutationFn: async (params: { email: string; phoneNumber: string }) => {
      const result = await insertSmsAuth({
        phoneNumber: params.phoneNumber,
        authType: AUTH_TYPE_FIND_PW,
        email: params.email,
      })
      return result.authKey
    },
    onSuccess: () => {
      haptic.success()
      // 발송 안내는 화면 전환(인증번호 input + 카운트다운 노출) 으로 충분 — toast 미사용
    },
    meta: { silent: true },
    onError: (error) => {
      haptic.error()
      // 계정 없음(이메일 불일치)은 화면(FindPwPage)에서 얼럿 + 화면 초기화로 처리 → toast 생략
      const { code } = parseApiError(error)
      if (
        code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND_BY_EMAIL ||
        code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND
      ) {
        return
      }
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().error(message)
    },
  })
}

/**
 * 비밀번호 찾기 인증 완료 뮤테이션
 * api: POST /app/v1/mobileAuth/updateSmsAuthVerify (authType=FP)
 *
 * 반환: `verified` (boolean)
 *  - `true`  → authKey + email을 store에 저장. 호출부는 reset-pw 화면으로 이동.
 *  - `false` → 인증번호 불일치. 호출부에서 input inline 에러 표시.
 *
 * `onError` 는 진짜 API 실패(네트워크·5xx 등)만 다룬다.
 */
export const useFindPw = () => {
  return useMutation({
    mutationFn: async (params: { email: string; authKey: string; authCode: string }) => {
      const verifyResult = await updateSmsAuthVerify(
        params.authKey,
        params.authCode,
        AUTH_TYPE_FIND_PW
      )
      if (verifyResult.verified) {
        // 재설정 페이지에서 사용할 데이터 저장
        useAuthFlowStore.getState().setResetPwData(params.authKey, params.email)
      }
      return verifyResult.verified
    },
    onSuccess: (verified) => {
      // 검증 성공 안내 (verified=false 는 코드 불일치 → 호출부에서 inline 에러)
      if (verified) useToastStore.getState().success(MSG.auth.verified)
    },
    meta: { silent: true },
    onError: (error) => {
      haptic.error()
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().error(message)
    },
  })
}
