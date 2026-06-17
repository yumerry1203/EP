import ImgNavCar from '@assets/images/onboarding/onboarding-navigation-car.png'
import ImgNavLine from '@assets/images/onboarding/onboarding-navigation-line.png'
import ImgNavMap from '@assets/images/onboarding/onboarding-navigation-map.png'
import ImgNavPin from '@assets/images/onboarding/onboarding-navigation-pin.png'
import { useEffect, useRef } from 'react'
import { Animated, Image, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'

interface NavigationOnboardingVisualProps {
  /** 현재 보이는 슬라이드인지 — true 진입 시 시퀀스 재생, 이탈 시 초기화 */
  isActive: boolean
  imageAlt: string
}

// Figma Con(x23 y286 314×242) 기준 상대 좌표. 자산은 디자인크기(px/2)로, Figma 노드 중심에 맞춰 배치.
const CON_W = 314
const CON_H = 242
// map: Figma node x1 y0 312×192 (자산 624×384 = 312×192 정확 일치)
const MAP_LEFT = 1
const MAP_TOP = 0
const MAP_W = 312
const MAP_H = 192
// car: 자산 235×147, Figma Car 노드(x55 y127 203×115) 중심(156.5,184.5) → left 39 top 111. 초기 우측(+264)에서 진입
const CAR_LEFT = 39
const CAR_TOP = 111
const CAR_W = 235
const CAR_H = 147
const CAR_ENTER_TX = 264
// line: 자산 346×41, Figma Line(y90 풀폭) 중심(157,94.3) → left -16 top 74
const LINE_LEFT = -16
const LINE_TOP = 74
const LINE_W = 346
const LINE_H = 41
// pin(Maker): 자산 74×91, Figma 노드(x123 y21 68×71.5) 중심(157,56.75) → left 120 top 11
const PIN_LEFT = 120
const PIN_TOP = 11
const PIN_W = 74
const PIN_H = 91
const PIN_ENTER_TY = -16
const PIN_START_SCALE = 0.85
// 등장 타이밍 (원본 Figma 상호작용)
const CAR_DELAY_MS = 100
const CAR_SPRING = { mass: 1, stiffness: 79, damping: 13 } as const
const LINE_DELAY_MS = 550
const LINE_SPRING = { mass: 1, stiffness: 675, damping: 30 } as const
const PIN_DELAY_MS = 700
const PIN_SPRING = { mass: 1, stiffness: 1067, damping: 20 } as const

/**
 * 온보딩 3번(navigation) 슬라이드 비주얼.
 * 지도(고정) → 100ms 차 우측 진입 → 550ms 경로선 등장 → 700ms 핀 하강 등장. (좌표 Figma Con 기준)
 */
export const NavigationOnboardingVisual = ({ isActive, imageAlt }: NavigationOnboardingVisualProps) => {
  const { sw } = useDesignScale()
  const carRef = useRef(new Animated.Value(0))
  const lineRef = useRef(new Animated.Value(0))
  const pinRef = useRef(new Animated.Value(0))

  useEffect(() => {
    const car = carRef.current
    const line = lineRef.current
    const pin = pinRef.current

    if (!isActive) {
      car.setValue(0)
      line.setValue(0)
      pin.setValue(0)
      return
    }

    const animation = Animated.parallel([
      Animated.spring(car, { toValue: 1, delay: CAR_DELAY_MS, useNativeDriver: true, ...CAR_SPRING }),
      Animated.spring(line, { toValue: 1, delay: LINE_DELAY_MS, useNativeDriver: true, ...LINE_SPRING }),
      Animated.spring(pin, { toValue: 1, delay: PIN_DELAY_MS, useNativeDriver: true, ...PIN_SPRING }),
    ])
    animation.start()

    return () => {
      animation.stop()
    }
  }, [isActive])

  const carTranslateX = carRef.current.interpolate({
    inputRange: [0, 1],
    outputRange: [sw(CAR_ENTER_TX), 0],
    extrapolate: 'clamp',
  })
  const lineOpacity = lineRef.current.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  })
  const pinOpacity = pinRef.current.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [0, 1, 1],
    extrapolate: 'clamp',
  })
  const pinTranslateY = pinRef.current.interpolate({
    inputRange: [0, 1],
    outputRange: [sw(PIN_ENTER_TY), 0],
    extrapolate: 'clamp',
  })
  const pinScale = pinRef.current.interpolate({
    inputRange: [0, 1],
    outputRange: [PIN_START_SCALE, 1],
    extrapolate: 'clamp',
  })

  return (
    <View
      style={{ width: sw(CON_W), height: sw(CON_H), overflow: 'hidden' }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={imageAlt}
    >
      <Image
        source={ImgNavMap}
        style={{ position: 'absolute', left: sw(MAP_LEFT), top: sw(MAP_TOP), width: sw(MAP_W), height: sw(MAP_H) }}
        resizeMode="contain"
      />

      {/* 차 — 우측에서 진입 (translateX) */}
      <Animated.Image
        source={ImgNavCar}
        style={{
          position: 'absolute',
          left: sw(CAR_LEFT),
          top: sw(CAR_TOP),
          width: sw(CAR_W),
          height: sw(CAR_H),
          transform: [{ translateX: carTranslateX }],
        }}
        resizeMode="contain"
      />

      {/* 경로선 — 페이드 등장 */}
      <Animated.Image
        source={ImgNavLine}
        style={{
          position: 'absolute',
          left: sw(LINE_LEFT),
          top: sw(LINE_TOP),
          width: sw(LINE_W),
          height: sw(LINE_H),
          opacity: lineOpacity,
        }}
        resizeMode="contain"
      />

      {/* 핀 — 위에서 하강 + 페이드 + 스케일 */}
      <Animated.Image
        source={ImgNavPin}
        style={{
          position: 'absolute',
          left: sw(PIN_LEFT),
          top: sw(PIN_TOP),
          width: sw(PIN_W),
          height: sw(PIN_H),
          opacity: pinOpacity,
          transform: [{ translateY: pinTranslateY }, { scale: pinScale }],
        }}
        resizeMode="contain"
      />
    </View>
  )
}

NavigationOnboardingVisual.displayName = 'NavigationOnboardingVisual'
