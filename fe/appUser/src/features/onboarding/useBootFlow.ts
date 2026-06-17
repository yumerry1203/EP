import * as Location from 'expo-location'
import * as Notifications from 'expo-notifications'
import * as SplashScreen from 'expo-splash-screen'
import { useCallback, useEffect, useRef, useState } from 'react'

import { storage } from '@/core/storage'
import { useIsAuthenticated,useIsAuthLoading } from '@/shared/stores/authStore'

import { onboardingAnalytics } from './onboarding.analytics'
/** Lottie onAnimationFinish 미수신 시 다음 화면으로 넘김 */
const LOTTIE_FINISH_FALLBACK_MS = 3000

// true: 앱 진입 시 권한 안내 먼저 노출
const SHOW_PERMISSION_GUIDE_BEFORE_ONBOARDING = true
// true: 앱 진입 시 온보딩 먼저 노출
const SHOW_ONBOARDING_BEFORE_LOGIN = true
const FIRST_LAUNCH_PERMISSION_GUIDE_SEEN_KEY = 'first-launch:permission-guide-seen'
const FIRST_LAUNCH_ONBOARDING_SEEN_KEY = 'first-launch:onboarding-seen' // legacy
const FIRST_LAUNCH_ONBOARDING_VERSION_KEY = 'first-launch:onboarding-version'
const ONBOARDING_VERSION = 1

export type FirstLaunchStep = 'permission' | 'onboarding' | 'done'

/** 이 시간이 지나도 초기화가 안 끝나면 stall UI 노출 */
const BOOT_STALL_TIMEOUT_MS = 5000

const getNextFirstLaunchStep = (params: {
  hasSeenPermissionGuide: boolean
  hasSeenOnboarding: boolean
}): FirstLaunchStep => {
  const { hasSeenPermissionGuide, hasSeenOnboarding } = params

  if (SHOW_PERMISSION_GUIDE_BEFORE_ONBOARDING && !hasSeenPermissionGuide) return 'permission'
  if (SHOW_ONBOARDING_BEFORE_LOGIN && !hasSeenOnboarding) return 'onboarding'

  return 'done'
}

/**
 * 앱 부팅 플로우 훅 — 스플래시, 온보딩, 권한 안내, 인증 리다이렉트 상태 관리
 */
export const useBootFlow = () => {
  const isAuthenticated = useIsAuthenticated()
  const isLoading = useIsAuthLoading()
  const [isFirstLaunchFlowReady, setIsFirstLaunchFlowReady] = useState(false)
  const [firstLaunchStep, setFirstLaunchStep] = useState<FirstLaunchStep>('done')
  const [isBootStalled, setIsBootStalled] = useState(false)
  /** fullScreen 부트 시 Lottie(또는 폴백)까지 포함한 스플래시 구간 종료 */
  const [isSplashDone, setIsSplashDone] = useState(false)

  const loadFirstLaunchFlow = useCallback(async () => {
    setIsFirstLaunchFlowReady(false)
    try {
      const [hasSeenPermissionGuide, hasSeenOnboardingLegacy, onboardingVersionRaw] = await Promise.all([
        storage.getItem(FIRST_LAUNCH_PERMISSION_GUIDE_SEEN_KEY),
        storage.getItem(FIRST_LAUNCH_ONBOARDING_SEEN_KEY),
        storage.getItem(FIRST_LAUNCH_ONBOARDING_VERSION_KEY),
      ])
      const onboardingVersion = Number.parseInt(onboardingVersionRaw ?? '0', 10)
      const hasSeenOnboarding =
        onboardingVersion >= ONBOARDING_VERSION || hasSeenOnboardingLegacy === 'true'

      setFirstLaunchStep(
        getNextFirstLaunchStep({
          hasSeenPermissionGuide: hasSeenPermissionGuide === 'true',
          hasSeenOnboarding,
        }),
      )
    } finally {
      setIsFirstLaunchFlowReady(true)
    }
  }, [])

  useEffect(() => {
    void loadFirstLaunchFlow()
  }, [loadFirstLaunchFlow])

  const isReady = !isLoading && isFirstLaunchFlowReady

  useEffect(() => {
    if (isReady) setIsBootStalled(false)
  }, [isReady])

  /** 부트 정적 PNG 레이아웃 확정 시 네이티브 스플래시 제거(이후 로티로 이어짐) */
  const nativeSplashHiddenRef = useRef(false)
  const handleLottieVisualReady = useCallback(() => {
    if (nativeSplashHiddenRef.current) return
    nativeSplashHiddenRef.current = true
    // JS 스플래시 PNG가 그려진 뒤에 숨기기(페이드/깜빡임 최소화)
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        SplashScreen.hideAsync()
      })
    })
  }, [])

  useEffect(() => {
    if (!isReady) return
    const timer = setTimeout(() => setIsSplashDone(true), LOTTIE_FINISH_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [isReady])

  const handleLottieAnimationFinish = useCallback(() => {
    setIsSplashDone(true)
  }, [])

  // stall 감지: 앱 시작 후 5초 이내에 초기화가 안 끝나면 스플래시 숨기고 에러 UI 노출
  const isReadyRef = useRef(isReady)
  isReadyRef.current = isReady

  useEffect(() => {
    const stalledTimer = setTimeout(() => {
      if (!isReadyRef.current) {
        setIsBootStalled(true)
        if (!nativeSplashHiddenRef.current) {
          nativeSplashHiddenRef.current = true
          void SplashScreen.hideAsync()
        }
      }
    }, BOOT_STALL_TIMEOUT_MS)
    return () => clearTimeout(stalledTimer)
  }, [])

  const handlePermissionGuideConfirm = useCallback(async () => {
    const result = { notification: 'unknown', location: 'unknown' } as {
      notification: 'granted' | 'denied' | 'undetermined' | 'unknown'
      location: 'granted' | 'denied' | 'undetermined' | 'unknown'
    }
    try {
      const noti = await Notifications.requestPermissionsAsync({
        ios: { allowAlert: true, allowBadge: true, allowSound: true },
      })
      result.notification = noti.granted
        ? 'granted'
        : noti.status === 'undetermined'
          ? 'undetermined'
          : 'denied'
    } catch {
      // 시뮬레이터·시스템 오류 등으로 실패해도 진행
    }
    try {
      const loc = await Location.requestForegroundPermissionsAsync()
      result.location = loc.granted
        ? 'granted'
        : loc.status === 'undetermined'
          ? 'undetermined'
          : 'denied'
    } catch {
      // 위치 요청 실패도 silent
    }
    onboardingAnalytics.permissionResult(result)

    try {
      await storage.setItem(FIRST_LAUNCH_PERMISSION_GUIDE_SEEN_KEY, 'true')
    } catch {
      // storage 실패해도 다음 단계 진행 (권한 안내는 비크리티컬)
    }
    await loadFirstLaunchFlow()
  }, [loadFirstLaunchFlow])

  const handleOnboardingComplete = async () => {
    try {
      await Promise.all([
        storage.setItem(FIRST_LAUNCH_ONBOARDING_SEEN_KEY, 'true'),
        storage.setItem(FIRST_LAUNCH_ONBOARDING_VERSION_KEY, String(ONBOARDING_VERSION)),
      ])
    } catch {
      // storage 실패해도 done 전환 (다음 실행 시 온보딩 재노출)
    }
    setFirstLaunchStep('done')
  }

  return {
    isAuthenticated,
    isReady,
    isSplashDone,
    isBootStalled,
    firstLaunchStep,
    loadFirstLaunchFlow,
    handleLottieVisualReady,
    handleLottieAnimationFinish,
    handlePermissionGuideConfirm,
    handleOnboardingComplete,
  }
}
