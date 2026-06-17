import analytics from '@react-native-firebase/analytics'

type AnalyticsPayload = Record<string, string | number | boolean | null | undefined>

/**
 * 최소 analytics 래퍼.
 * - Firebase Analytics 로깅
 * - 개발 모드에서는 콘솔 출력 병행
 */
export const trackEvent = (eventName: string, payload?: AnalyticsPayload): void => {
  const run = async () => {
    try {
      if (__DEV__) {
        console.info('[analytics]', eventName, payload)
      }
      await analytics().logEvent(eventName, payload)
    } catch (error) {
      if (__DEV__) console.warn('[analytics] trackEvent error', error)
    }
  }
  void run()
}
