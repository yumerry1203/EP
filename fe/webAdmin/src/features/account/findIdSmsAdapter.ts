import { AUTH_TYPE_FIND_ID, insertSmsAuth, updateSmsAuthVerify } from '@repo/api/mobile-auth'

import type { MobileAuthApiAdapter } from '@/shared/types/mobileAuth'

/**
 * 아이디 찾기 SMS API 어댑터
 * insertSmsAuth (authType=FI, name + phoneNumber) → updateSmsAuthVerify (authType: FI)
 */
export const createFindIdSmsAdapter = (getName: () => string): MobileAuthApiAdapter => {
  return {
    async sendCode(phoneNumber: string) {
      const res = await insertSmsAuth({ phoneNumber, authType: AUTH_TYPE_FIND_ID, name: getName() })
      return { authKey: res.authKey, expireSeconds: res.expireSeconds }
    },
    async verifyCode({ authKey, authCode }) {
      const res = await updateSmsAuthVerify(authKey, authCode, AUTH_TYPE_FIND_ID)
      return { verified: res.verified }
    },
  }
}
