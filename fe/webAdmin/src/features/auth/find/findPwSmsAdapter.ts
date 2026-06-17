import { AUTH_TYPE_FIND_PW, insertSmsAuth, updateSmsAuthVerify } from '@repo/api/mobile-auth'

import type { MobileAuthApiAdapter } from '@/shared/types/mobileAuth'

/** 비밀번호 찾기 SMS API 어댑터: insertSmsAuth (authType=FP, email + phoneNumber) → updateSmsAuthVerify */
export const createFindPwSmsAdapter = (getEmail: () => string): MobileAuthApiAdapter => {
  return {
    async sendCode(phoneNumber: string) {
      const res = await insertSmsAuth({ phoneNumber, authType: AUTH_TYPE_FIND_PW, email: getEmail().trim() })
      return { authKey: res.authKey, expireSeconds: res.expireSeconds }
    },
    async verifyCode({ authKey, authCode }) {
      const res = await updateSmsAuthVerify(authKey, authCode, AUTH_TYPE_FIND_PW)
      return { verified: res.verified }
    },
  }
}
