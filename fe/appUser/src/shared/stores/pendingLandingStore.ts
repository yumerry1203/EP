import { create } from 'zustand'

/**
 * 딥링크/푸시 보류 목적지 — 비로그인 상태로 알림 랜딩 진입 시 목표를 저장했다가
 * 로그인 완료 후 복귀시키는 1회용 슬롯.
 *
 * - 저장: `navigateToLanding`(FCM 푸시 탭·앱 스킴 진입)이 **비인증** 이면 목표 경로를 set.
 *   (`(app)` 가드가 로그인으로 보내 목표가 유실되는 것을 보완)
 * - 소비: 로그인 완료(`applyAppLoginStepResult` 완료 분기 — **명시 로그인·콜드스타트 자동로그인 공통**)가
 *   `consumePending()` 으로 꺼내 기본 `completeRedirect` 대신 그 경로로 이동.
 */
interface PendingLandingState {
  /** 로그인 후 복귀할 appUser 라우트 경로. null 이면 없음 */
  pendingHref: string | null
  setPending: (href: string) => void
  /** 보류 경로를 반환하고 비운다(1회용). 없으면 null */
  consumePending: () => string | null
}

export const usePendingLandingStore = create<PendingLandingState>((set, get) => ({
  pendingHref: null,
  setPending: (href) => set({ pendingHref: href }),
  consumePending: () => {
    const href = get().pendingHref
    if (href) set({ pendingHref: null })
    return href
  },
}))
