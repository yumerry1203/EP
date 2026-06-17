import ImgInviteBase from '@assets/images/onboarding/onboarding-invite-base.svg'
import ImgInviteLetter from '@assets/images/onboarding/onboarding-invite-letter.png'
import { useEffect, useRef } from 'react'
import { Animated, View } from 'react-native'

import { useDesignScale } from '@/shared/lib/design-scale'

interface InviteOnboardingVisualProps {
  /** 현재 보이는 슬라이드인지 — true 진입 시 편지 등장, 이탈 시 초기화 */
  isActive: boolean
  imageAlt: string
}

// 일러스트 표시 크기
const FRAME_W = 257
const FRAME_H = 304
// 편지 최종 위치·크기 (frame 좌상단 기준, 우체통 투입구)
const LETTER_W = 39
const LETTER_H = 32
const LETTER_REST_LEFT = 56
const LETTER_REST_TOP = 12
// 등장 시작 오프셋: 초기 y ≈ -20 → 최종 y 12, 즉 휴지 위치 대비 -32 (위에서 투입구로 하강)
const LETTER_ENTER_TRANSLATE_Y = -32
// 등장 지연 (계획서 §4 / 원본 Figma 상호작용 800ms)
const LETTER_DELAY_MS = 800
// 원본 Figma spring: mass 1, stiffness 600, damping 15
const LETTER_SPRING = { mass: 1, stiffness: 600, damping: 15 } as const

/**
 * 온보딩 1번(invite) 슬라이드 비주얼.
 * 사람/우체통 일러스트(SVG)는 고정, 편지(파란 봉투)만 위에서 우체통 투입구로 하강하며 등장한다.
 * 일러스트는 SVG(react-native-svg)로 렌더 — PNG 로 그리면 하단 페이드 회색 띠가 보이는 이슈가 SVG 렌더에선 사라짐.
 */
export const InviteOnboardingVisual = ({ isActive, imageAlt }: InviteOnboardingVisualProps) => {
  const { sw } = useDesignScale()
  // 0 → 1 진행값. translateY·opacity 를 interpolate 로 파생 (스케일 의존 초기값 회피)
  const progressRef = useRef(new Animated.Value(0))

  useEffect(() => {
    const progress = progressRef.current

    if (!isActive) {
      progress.setValue(0)
      return
    }

    const animation = Animated.spring(progress, {
      toValue: 1,
      delay: LETTER_DELAY_MS,
      useNativeDriver: true,
      ...LETTER_SPRING,
    })
    animation.start()

    return () => {
      animation.stop()
    }
  }, [isActive])

  const progress = progressRef.current
  const letterTranslateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [sw(LETTER_ENTER_TRANSLATE_Y), 0],
    extrapolate: 'clamp',
  })
  const letterOpacity = progress.interpolate({
    inputRange: [0, 0.4, 1],
    outputRange: [0, 1, 1],
    extrapolate: 'clamp',
  })

  return (
    <View
      style={{ width: sw(FRAME_W), height: sw(FRAME_H) }}
      accessible
      accessibilityRole="image"
      accessibilityLabel={imageAlt}
    >
      <ImgInviteBase width={sw(FRAME_W)} height={sw(FRAME_H)} />

      {/* 편지 레이어 — translateY/opacity 타임라인 애니메이션 전용(AppImage·expo-image 로는 동일 제어 어려움) */}
      <Animated.Image
        source={ImgInviteLetter}
        style={{
          position: 'absolute',
          left: sw(LETTER_REST_LEFT),
          top: sw(LETTER_REST_TOP),
          width: sw(LETTER_W),
          height: sw(LETTER_H),
          opacity: letterOpacity,
          transform: [{ translateY: letterTranslateY }],
        }}
        resizeMode="contain"
      />
    </View>
  )
}

InviteOnboardingVisual.displayName = 'InviteOnboardingVisual'
