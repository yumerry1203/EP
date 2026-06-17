/** invitation 도메인 queryKey 상수 — invalidate 일관성 보장 */

/** `inviteInfoQueryKey` 계열 전부 무효화할 때 (접두사 일치) */
export const INVITE_INFO_QUERY_KEY_BASE = ['invite', 'info'] as const

export const inviteInfoQueryKey = (clientNameEnglish: string | undefined, inviteEmail: string | undefined) =>
  [...INVITE_INFO_QUERY_KEY_BASE, clientNameEnglish, inviteEmail] as const
