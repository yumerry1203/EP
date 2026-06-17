import { getTermsList as getSignupTermsList } from '@repo/api/signup'
import { useQuery } from '@tanstack/react-query'

/** 회원가입 약관 목록 쿼리 키 — TERMS_VERSION_MISMATCH 시 무효화와 동일해야 함 */
export const SIGNUP_TERMS_QUERY_KEY = ['signup', 'getTermsList'] as const

/**
 * 회원가입 전용 약관 목록 (POST .../signup/getTermsList)
 */
export const useGetSignupTermsList = () =>
  useQuery({
    queryKey: SIGNUP_TERMS_QUERY_KEY,
    queryFn: () => getSignupTermsList(),
  })
