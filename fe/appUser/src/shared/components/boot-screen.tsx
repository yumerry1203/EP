import { Image } from 'expo-image'
import LottieView from 'lottie-react-native'
import React, { useCallback, useEffect, useRef } from 'react'
import { ActivityIndicator, Platform, View } from 'react-native'

import { colors } from '@/shared/config/theme'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'
// 네이티브 splash-icon.png 와 분리된 "화면용" 부트 이미지
const bootScreenImage = require('@assets/images/icon.png')
const bootSplashLottie = require('@assets/lottie/Moggoji_splash.json')

const fullScreenImageStyle = {
  width: '100%' as const,
  height: '100%' as const,
}

interface BootScreenProps {
  /** 빈 문자열이면 메시지 영역 숨김 */
  message?: string
  description?: string
  actionLabel?: string
  onPressAction?: () => void
  showSpinner?: boolean
  /** true 이면 스플래시 이미지를 화면 전체에 표시 (네이티브 스플래시 재현) */
  fullScreen?: boolean
  /** fullScreen: 정적 PNG가 레이아웃 확정된 뒤(네이티브 스플래시 숨김 타이밍) */
  onLottieVisualReady?: () => void
  /** fullScreen: 로티 1회 재생 완료 */
  onLottieAnimationFinish?: () => void
}

const SplashVisual = () => {
  return (
    <Image
      source={bootScreenImage}
      contentFit="contain"
      accessibilityIgnoresInvertColors
      style={fullScreenImageStyle}
    />
  )
}
SplashVisual.displayName = 'SplashVisual'

const MIN_LOTTIE_MS = 2000

/**
 * fullScreen 부트: 로티 애니메이션 (네이티브 스플래시 숨김 → 로티 재생 → 완료 콜백)
 */
const FullScreenSplashSequence = ({
  onLottieVisualReady,
  onLottieAnimationFinish,
}: Pick<BootScreenProps, 'onLottieVisualReady' | 'onLottieAnimationFinish'>) => {
  const lottieRef = useRef<LottieView>(null)
  const mountTimeRef = useRef(Date.now())
  const nativeHandoffRef = useRef(false)

  const notifyNativeHandoff = useCallback(() => {
    if (nativeHandoffRef.current || !onLottieVisualReady) return
    nativeHandoffRef.current = true
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        void onLottieVisualReady()
      })
    })
  }, [onLottieVisualReady])

  useEffect(() => {
    notifyNativeHandoff()
    // iOS: LottieView가 완전히 마운트된 뒤 play() 호출해야 onAnimationFinish가 정상 동작
    const delay = Platform.OS === 'ios' ? 100 : 0
    const timer = setTimeout(() => {
      lottieRef.current?.play()
    }, delay)
    return () => clearTimeout(timer)
  }, [notifyNativeHandoff])

  const handleAnimationFinish = useCallback(() => {
    const elapsed = Date.now() - mountTimeRef.current
    const remaining = Math.max(0, MIN_LOTTIE_MS - elapsed)
    if (remaining > 0) {
      setTimeout(() => onLottieAnimationFinish?.(), remaining)
    } else {
      onLottieAnimationFinish?.()
    }
  }, [onLottieAnimationFinish])

  return (
    <View className="flex-1 bg-background">
      <LottieView
        ref={lottieRef}
        source={bootSplashLottie}
        autoPlay={false}
        loop={false}
        resizeMode="contain"
        style={fullScreenImageStyle}
        onAnimationFinish={handleAnimationFinish}
      />
    </View>
  )
}
FullScreenSplashSequence.displayName = 'FullScreenSplashSequence'

export const BootScreen = ({
  message = '앱을 준비하고 있어요',
  description,
  actionLabel,
  onPressAction,
  showSpinner = true,
  fullScreen = false,
  onLottieVisualReady,
  onLottieAnimationFinish,
}: BootScreenProps) => {
  if (fullScreen) {
    return (
      <FullScreenSplashSequence
        onLottieVisualReady={onLottieVisualReady}
        onLottieAnimationFinish={onLottieAnimationFinish}
      />
    )
  }

  return (
    <View className="flex-1 items-center justify-center bg-background px-6">
      <SplashVisual />

      {message ? (
        <Text variant="title-5" className="mt-8 text-center text-foreground">
          {message}
        </Text>
      ) : null}

      {description ? (
        <Text variant="m-10" className="mt-3 text-center text-gray-2">
          {description}
        </Text>
      ) : null}

      {showSpinner ? (
        <View className="mt-8">
          <ActivityIndicator size="large" color={colors.primary} />
        </View>
      ) : null}

      {actionLabel && onPressAction ? (
        <Button size="lg" className="mt-8 w-full" onPress={onPressAction}>
          {actionLabel}
        </Button>
      ) : null}
    </View>
  )
}
BootScreen.displayName = 'BootScreen'
