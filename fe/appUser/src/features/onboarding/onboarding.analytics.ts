import { trackEvent } from '@/shared/lib/analytics'
export const onboardingAnalytics = {
  viewSlide: (params: { slideId: string; index: number; total: number }) => {
    trackEvent('onboarding_view_slide', params)
  },
  tapNext: (params: { slideId: string; index: number }) => {
    trackEvent('onboarding_tap_next', params)
  },
  swipeSlide: (params: { fromIndex: number; toIndex: number }) => {
    trackEvent('onboarding_swipe_slide', params)
  },
  tapSkip: (params: { index: number }) => {
    trackEvent('onboarding_tap_skip', params)
  },
  complete: () => {
    trackEvent('onboarding_complete')
  },
  confirmPermissionGuide: () => {
    trackEvent('onboarding_confirm_permission_guide')
  },
  permissionResult: (params: {
    notification: 'granted' | 'denied' | 'undetermined' | 'unknown'
    location: 'granted' | 'denied' | 'undetermined' | 'unknown'
  }) => {
    trackEvent('onboarding_permission_result', params)
  },
}
