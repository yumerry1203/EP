import { insertAgreeTerms } from '@repo/api/terms'
import { useMutation } from '@tanstack/react-query'
import { router } from 'expo-router'

import { toHref } from '@/shared/lib/router'
import { MSG } from '@/shared/messages/ko'
import { useAuthFlowStore } from '@/shared/stores/authFlowStore'
import { useAuthStore } from '@/shared/stores/authStore'
import { usePendingLandingStore } from '@/shared/stores/pendingLandingStore'
import { useToastStore } from '@/shared/stores/toastStore'

/**
 * 약관 재동의 mutation
 *
 * 서버: POST /app/v1/terms/insertAgreeTerms (ACCESS_TOKEN 필수)
 * 성공 시 `pendingReagreeTermsList` 비우고 인증 상태 set 후 메인 화면으로 이동.
 *
 * 진입 흐름:
 *   `applyAppLoginStepResult` 가 termsReagreeRequired=true 시 setAuthenticated 호출을 보류하고
 *   `/(auth)/terms-reagree` 로 replace. 본 mutation 의 onSuccess 에서 setAuthenticated(true) 를
 *   호출해 (auth) → (app) 라우트 전환을 완성한다.
 *
 * @todo 기획 confirm 필요: 동의 완료 후 라우팅 정책
 *   - 현재: `/(app)/today` 로 일괄 이동
 *   - webAdmin: userRole==='U' 면 `/auth/result/access`, 그 외 `/event/list` 로 분기
 *   - appUser 는 단일 사용자 역할 위주라 today 일괄 이동이 자연스러울 수 있으나 확인 필요.
 */
export const useTermsReagree = () => {
  return useMutation({
    // 멱등(동일 termsNo+version 재동의는 서버에서 멱등 처리 가정) — NETWORK/5xx 시 시스템 에러 오버레이에서 재시도 허용
    meta: { retryOnNetworkError: true },
    mutationFn: (items: { termsNo: number; version: string }[]) => insertAgreeTerms(items),
    onSuccess: () => {
      // CONVENTION §7.4 — mutation 콜백은 렌더 외부이므로 셀렉터 구독 대신 getState() 사용
      useAuthFlowStore.getState().setPendingReagreeTermsList(null)
      useAuthStore.getState().setAuthenticated(true)
      useToastStore.getState().success(MSG.termsReagree.agreed)
      // 비로그인 딥링크/푸시 진입 시 보류된 목표가 있으면 복귀 (없으면 기본 today)
      router.replace(toHref(usePendingLandingStore.getState().consumePending() ?? '/(app)/today'))
    },
  })
}
