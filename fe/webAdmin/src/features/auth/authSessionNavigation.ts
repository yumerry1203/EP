import type { UserContextUser } from '@repo/api/auth'
import type { TermsReagreeItem } from '@repo/api/terms'
import type { useNavigate } from '@tanstack/react-router'

import { router } from '@/app/router/router'
import { type CurrentClient } from '@/entities/auth/types'
import { clearSignupCompleted } from '@/shared/lib/auth/storage'

export type NavigateFn = ReturnType<typeof useNavigate>

/**
 * returnTo 딥링크 보안 검증
 * - `/`로 시작하고, `//`(프로토콜 상대 URL)·`http`·`javascript:` 차단
 * - 내부 경로만 허용
 */
const isSafeReturnTo = (path: unknown): path is string => {
  if (typeof path !== 'string') return false
  if (!path.startsWith('/') || path.startsWith('//')) return false
  if (/[\r\n]/.test(path)) return false
  return !/^\/?(https?:|javascript:)/i.test(path)
}

/**
 * 로그인 직후 역할별 이동
 * - 참가자(`U`) → access 안내 (returnTo 무시)
 * - 그 외 → `redirect` search param이 있으면 해당 경로 복귀, 없으면 행사 목록
 */
export const navigateAfterLoginByRole = (role: string, navigate: NavigateFn) => {
  if (role === 'U') {
    navigate({ to: '/auth/result/$variant', params: { variant: 'access' }, replace: true })
    return
  }
  clearSignupCompleted()
  const returnTo = router.state.location.search['redirect']
  if (isSafeReturnTo(returnTo)) {
    navigate({ to: returnTo })
    return
  }
  navigate({ to: '/event/list' })
}

/**
 * 다탭 `auth-storage` 병합 후 — 로그인·회사선택 완료와 동일한 목적지 규칙.
 * (재동의 → terms-reagree, 조직 미선택 → select-client, U → access, 그 외 → event/list)
 */
export const navigateToSessionAfterCrossTabSync = (input: {
  user: UserContextUser | null
  currentClient: CurrentClient | null
  pendingReagreeTermsList: TermsReagreeItem[] | null
}): void => {
  if (input.user == null) return
  const list = input.pendingReagreeTermsList
  if (list != null && list.length > 0) {
    void router.navigate({ to: '/auth/terms-reagree' })
    return
  }
  if (input.currentClient == null) {
    void router.navigate({ to: '/auth/select-client' })
    return
  }
  const imperativeNavigate: NavigateFn = (opts) => router.navigate(opts)
  navigateAfterLoginByRole(input.user.userRole, imperativeNavigate)
}
