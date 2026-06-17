import { getFindId } from '@repo/api/account'
import { AUTH_TYPE_FIND_ID, insertSmsAuth, updateSmsAuthVerify } from '@repo/api/mobile-auth'
import { useMutation } from '@tanstack/react-query'

import { BIZ_ERROR_CODES, getApiErrorMessage, parseApiError } from '@/shared/config/api'
import { haptic } from '@/shared/lib/haptic'
import { MSG } from '@/shared/messages/ko'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 아이디 찾기 SMS 발송 뮤테이션
 * api: POST /app/v1/mobileAuth/insertSmsAuth (authType=FI)
 * - 이름 + 휴대전화번호로 계정 존재 여부 확인 후 SMS 발송
 * @returns authKey (다음 단계에서 updateSmsAuthVerify + getFindId에 사용)
 */
export const useSendSmsForFindId = () => {
  return useMutation({
    mutationFn: async (params: { name: string; phoneNumber: string }) => {
      const result = await insertSmsAuth({
        phoneNumber: params.phoneNumber,
        authType: AUTH_TYPE_FIND_ID,
        name: params.name,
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
      // 계정 없음(이름 불일치)은 화면(FindIdPage)에서 얼럿 + 화면 초기화로 처리 → toast 생략
      const { code } = parseApiError(error)
      if (
        code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND_BY_NAME ||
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
 * 아이디 찾기 SMS 인증번호 검증 뮤테이션
 * api: POST /app/v1/mobileAuth/updateSmsAuthVerify (authType=FI)
 *
 * 반환: `verified` (boolean)
 *  - `true`  → 호출부에서 getFindId 호출로 진행.
 *  - `false` → 인증번호 불일치. 호출부에서 input inline 에러 표시.
 *
 * `onError` 는 진짜 API 실패(네트워크·5xx 등)만 다룬다.
 */
export const useVerifySmsForFindId = () => {
  return useMutation({
    mutationFn: async (params: { authKey: string; authCode: string }) => {
      const result = await updateSmsAuthVerify(params.authKey, params.authCode, AUTH_TYPE_FIND_ID)
      return result.verified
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

/**
 * 아이디 찾기 뮤테이션 (verify 통과 후 호출)
 * api: POST /app/v1/account/getFindId
 *
 * 성공 시 `emailInfoList` 반환 → 호출부(FindIdPage)에서 store 저장 + select-id 이동.
 * 일치 계정 없음은 서버가 **`ACCOUNT_NOT_FOUND`(31402) 에러**로 응답한다(빈 배열 아님).
 * → 호출부에서 안내 팝업 + 화면 초기화로 처리하므로 `onError` 는 toast 를 띄우지 않는다
 *   (기획 APP_LOGIN_0201_P note 10). 그 외 진짜 API 실패(네트워크·5xx 등)만 toast.
 */
export const useFindId = () => {
  return useMutation({
    mutationFn: async (params: { name: string; phoneNumber: string; authKey: string }) => {
      const result = await getFindId(params.name, params.phoneNumber, params.authKey)
      return result.emailInfoList
    },
    meta: { silent: true },
    onError: (error) => {
      const { code } = parseApiError(error, '')
      if (code === BIZ_ERROR_CODES.ACCOUNT_NOT_FOUND) return
      haptic.error()
      const message = getApiErrorMessage(error, '')
      if (message) useToastStore.getState().error(message)
    },
  })
}
