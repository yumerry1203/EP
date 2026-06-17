import { insertAgreeTerms } from '@repo/api/terms'
import { useMutation } from '@tanstack/react-query'
import { useNavigate } from '@tanstack/react-router'
import { useCallback } from 'react'

import { useAuthStore } from '@/entities/auth/store'

/**
 * 약관 동의 mutation
 * docs: POST /web/v1/terms/insertAgreeTerms
 * 권한: ACCESS_TOKEN (로그인 사용자)
 */
export const useTermsReagree = () => {
  const navigate = useNavigate()
  const setPendingReagreeTerms = useAuthStore((s) => s.setPendingReagreeTerms)

  const mutation = useMutation({
    mutationFn: (items: Array<{ termsNo: number; version: string }>) => insertAgreeTerms(items),
  })
  const { mutateAsync } = mutation

  const handleAgree = useCallback(
    async (items: Array<{ termsNo: number; version: string }>) => {
      try {
        await mutateAsync(items)
        setPendingReagreeTerms(null)
        // mutation 완료 시점의 최신 role을 getState()로 참조 (클로저 스냅샷 방지)
        const userRole = useAuthStore.getState().user?.userRole
        if (userRole === 'U') {
          navigate({ to: '/auth/result/$variant', params: { variant: 'access' }, replace: true })
        } else {
          navigate({ to: '/event/list', replace: true })
        }
      } catch {
        // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      }
    },
    [mutateAsync, setPendingReagreeTerms, navigate]
  )

  return { ...mutation, handleAgree }
}
