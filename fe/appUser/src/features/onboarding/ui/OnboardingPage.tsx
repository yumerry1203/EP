import { colors as efColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { useEffect, useRef } from 'react'
import {
  AccessibilityInfo,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  useWindowDimensions,
  View,
} from 'react-native'
import { useSafeAreaInsets } from 'react-native-safe-area-context'

import { onboardingAnalytics } from '@/features/onboarding/onboarding.analytics'
import { InviteOnboardingVisual } from '@/features/onboarding/ui/InviteOnboardingVisual'
import { NavigationOnboardingVisual } from '@/features/onboarding/ui/NavigationOnboardingVisual'
import { RealtimeNotificationVisual } from '@/features/onboarding/ui/RealtimeNotificationVisual'
import { ScheduleOnboardingVisual } from '@/features/onboarding/ui/ScheduleOnboardingVisual'
import { useDesignScale } from '@/shared/lib/design-scale'
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { Text } from '@/shared/ui/text'

import { useOnboarding } from '../useOnboarding'

interface OnboardingPageProps {
  onComplete?: () => void
}

// 배경 그라데이션
const BG_GRADIENT_HEIGHT = 312
// Figma 고정 위치 — 제목은 safe-area 상단 아래 80 고정
const TITLE_TOP = 80
// 설명('…선택하세요') 아래 ~ 비주얼 간격(디자인 px) — 슬라이드별 상이
const SLIDE_VISUAL_GAP: Record<string, number> = {
  invite: 52,
  'my-schedule': 54,
  navigation: 72,
  'realtime-noti': 42,
}
export const OnboardingPage = ({ onComplete }: OnboardingPageProps) => {
  const { width: screenWidth } = useWindowDimensions()
  const { top, bottom } = useSafeAreaInsets()
  const { sw } = useDesignScale()
  const scrollRef = useRef<ScrollView>(null)
  const currentIndexRef = useRef(0)
  const {
    slides,
    currentIndex,
    isLastSlide,
    handleChangeIndex,
    handleNext,
    handleSkip,
  } = useOnboarding({ onComplete })
  useEffect(() => {
    currentIndexRef.current = currentIndex
  }, [currentIndex])

  useEffect(() => {
    const current = slides[currentIndex]
    if (!current) return

    onboardingAnalytics.viewSlide({
      slideId: current.id,
      index: currentIndex,
      total: slides.length,
    })

    void AccessibilityInfo.announceForAccessibility(
      `온보딩 ${currentIndex + 1} / ${slides.length}. ${current.title} ${current.highlightText}`,
    )
  }, [currentIndex, slides])

  // 스와이프 종료 시 인덱스 산출 → 활성 슬라이드 갱신 + analytics
  const handleMomentumScrollEnd = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    if (!screenWidth) return
    const nextIndex = Math.round(event.nativeEvent.contentOffset.x / screenWidth)
    if (nextIndex !== currentIndexRef.current) {
      onboardingAnalytics.swipeSlide({
        fromIndex: currentIndexRef.current,
        toIndex: nextIndex,
      })
      handleChangeIndex(nextIndex)
    }
  }

  const scrollToIndex = (index: number) => {
    scrollRef.current?.scrollTo({ x: index * screenWidth, animated: true })
  }

  const handlePressNext = () => {
    if (isLastSlide) {
      handleNext()
      return
    }

    const nextIndex = currentIndex + 1
    scrollToIndex(nextIndex)
    handleChangeIndex(nextIndex)
  }

  const handlePressIndicator = (index: number) => {
    scrollToIndex(index)
    handleChangeIndex(index)
  }

  return (
    <View className="flex-1 bg-background">
      {/* 공통 배경 그라데이션 — 흰 배경 위 brand→white 4% 알파, 상단 336px (터치 비차단) */}
      <LinearGradient
        colors={[efColors.primary[10], efColors.background]}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 1 }}
        pointerEvents="none"
        style={{ position: 'absolute', top: 0, left: 0, right: 0, height: BG_GRADIENT_HEIGHT }}
      />
      {/* 슬라이더 — 소량(4개) 고정 페이저: ScrollView + pagingEnabled + map (가상화 불필요) */}
      <View className="flex-1" style={{ paddingTop: top }}>
        <ScrollView
          ref={scrollRef}
          horizontal
          pagingEnabled
          showsHorizontalScrollIndicator={false}
          onMomentumScrollEnd={handleMomentumScrollEnd}
        >
          {slides.map((item, slideIndex) => {
            return (
              <View key={item.id} style={{ width: screenWidth, height: '100%' }}>
                {/* 제목블록(고정 top 80) + 비주얼(설명 아래 슬라이드별 gap) 흐름 배치 */}
                <View className="absolute left-0 right-0" style={{ top: sw(TITLE_TOP) }}>
                  {/* 제목·설명 */}
                  <View className="px-6">
                    <Text variant="m-1" className="text-center text-foreground">
                      {item.title}{' '}
                      <Text variant="m-1" className="text-primary">{item.highlightText}</Text>
                    </Text>
                    <Text variant="m-5" className="text-gray-2 mt-5 text-center">
                      {item.description}
                    </Text>
                  </View>

                  {/* 비주얼 — 설명 아래 슬라이드별 간격 */}
                  <View
                    className="items-center"
                    style={{ marginTop: sw(SLIDE_VISUAL_GAP[item.id] ?? 52) }}
                  >
                    {item.id === 'invite' ? (
                      <InviteOnboardingVisual
                        isActive={slideIndex === currentIndex}
                        imageAlt={item.imageAlt}
                      />
                    ) : item.id === 'my-schedule' ? (
                      <ScheduleOnboardingVisual
                        isActive={slideIndex === currentIndex}
                        imageAlt={item.imageAlt}
                      />
                    ) : item.id === 'navigation' ? (
                      <NavigationOnboardingVisual
                        isActive={slideIndex === currentIndex}
                        imageAlt={item.imageAlt}
                      />
                    ) : (
                      <RealtimeNotificationVisual
                        isActive={slideIndex === currentIndex}
                        imageAlt={item.imageAlt}
                      />
                    )}
                  </View>
                </View>
              </View>
            )
          })}
        </ScrollView>
      </View>

      {/* 하단 컨트롤 - px-6 패딩 적용 */}
      <View className="px-6" style={{ paddingBottom: Math.max(bottom, 24) }}>
        {/* 페이지 인디케이터 */}
        <View className="flex-row items-center justify-center gap-2 mb-8">
          {slides.map((slide, idx) => (
            <Pressable
              key={slide.id}
              onPress={() => handlePressIndicator(idx)}
              accessibilityRole="button"
              accessibilityLabel={`온보딩 ${idx + 1} 페이지로 이동`}
              accessibilityState={{ selected: idx === currentIndex }}
              className={cn('h-2 rounded-full', idx === currentIndex ? 'w-4 bg-primary' : 'w-2 bg-input')}
            />
          ))}
        </View>

        {/* 다음/시작하기 버튼 */}
        <Button
          size="lg"
          className="w-full"
          variant="gradient"
          onPress={handlePressNext}
          accessibilityRole="button"
          accessibilityLabel={isLastSlide ? '온보딩 완료하고 시작하기' : '다음 온보딩 보기'}
          accessibilityHint={isLastSlide ? '온보딩을 종료하고 로그인 화면으로 이동합니다.' : undefined}
        >
          {isLastSlide ? '시작하기' : '다음'}
        </Button>

        {/* 건너뛰기 */}
        <Pressable
          onPress={handleSkip}
          disabled={isLastSlide}
          className="mt-6 mx-auto"
          style={isLastSlide ? { opacity: 0 } : undefined}
          accessibilityElementsHidden={isLastSlide}
          accessibilityRole="button"
          accessibilityLabel="건너뛰기"
          accessibilityHint="온보딩을 건너뛰고 로그인 화면으로 이동합니다."
        >
          <Text variant="m-12" className="text-gray-2 underline underline-offset-2">건너뛰기</Text>
        </Pressable>
      </View>
    </View>
  )
}

OnboardingPage.displayName = 'OnboardingPage'
