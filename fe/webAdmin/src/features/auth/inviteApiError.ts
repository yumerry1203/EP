import { BIZ_ERROR_CODES, parseApiError } from '@repo/api'

export type InviteGuestFlowErrorAction =
  | { kind: 'none' }
  | { kind: 'redirect-login'; message: string }
  | { kind: 'alert'; message: string }

/**
 * 게스트 초대 플로우(getInviteInfo · insertSignup) API 에러 UX 분기.
 * 서버 message만 표시(없으면 사일런트). INVITE_ALREADY_REGISTERED(31804)만 로그인 유도.
 * getInviteInfo: 31808(INVITE_VERIFICATION_FAILED)은 서버 message alert 경로로 처리됨.
 * insertSignup: 31801(INVITE_NOT_FOUND)도 alert 경로.
 */
export const resolveInviteGuestFlowError = (error: unknown): InviteGuestFlowErrorAction => {
  const { code, message } = parseApiError(error, '')
  const serverMessage = message.trim() || undefined

  if (!serverMessage) {
    return { kind: 'none' }
  }

  if (code === BIZ_ERROR_CODES.INVITE_ALREADY_REGISTERED) {
    return { kind: 'redirect-login', message: serverMessage }
  }

  return { kind: 'alert', message: serverMessage }
}

// 31804(INVITE_ALREADY_REGISTERED)는 제외 — redirect-login 경로(로그인 유도)로 처리
/** 회사 선택 화면에서 stale 초대를 목록에서 제거할 에러 코드 */
export const shouldRemoveStaleInviteFromPendingList = (code?: number | string): boolean => {
  if (code == null) return false
  const numericCode = Number(code)
  return (
    numericCode === BIZ_ERROR_CODES.INVITE_NOT_FOUND ||
    numericCode === BIZ_ERROR_CODES.INVITE_EXPIRED ||
    numericCode === BIZ_ERROR_CODES.INVITE_ALREADY_PROCESSED ||
    numericCode === BIZ_ERROR_CODES.INVITE_ALREADY_CLIENT_MEMBER
  )
}
