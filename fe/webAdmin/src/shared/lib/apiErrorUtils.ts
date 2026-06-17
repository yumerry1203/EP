import { BIZ_ERROR_CODES } from '@repo/api'
import type { ApiError } from '@repo/api/types'

/**
 * 429(HTTP) 또는 BIZ_ERROR_CODES.TOO_MANY_REQUESTS(13005) 에러 여부.
 * ApiError.code가 number | string 유니온 — Number() 변환으로 통일.
 */
export const isRateLimitApiError = (error: unknown): boolean => {
  const e = error as Partial<ApiError & { status: number }>
  if (e.status === 429) return true
  if (e.code === BIZ_ERROR_CODES.TOO_MANY_REQUESTS) return true
  if (typeof e.code === 'string' && Number(e.code) === BIZ_ERROR_CODES.TOO_MANY_REQUESTS) return true
  return false
}
