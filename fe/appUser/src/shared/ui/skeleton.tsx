import { gradientColors } from '@repo/design-token/tokens'
import { LinearGradient } from 'expo-linear-gradient'
import { type ReactNode, useEffect, useRef, useState } from 'react'
import { Animated, Easing, type LayoutChangeEvent, StyleSheet, View, type ViewProps } from 'react-native'

import { cn } from '@/shared/lib/utils'

// ----------------------------------------------------------------
// Shimmer sweep — 밝은 빛 띠가 좌→우로 박스를 통과하는 모션
// (SAP Fiori 류 skeleton. 기존 opacity pulse 대체)
// ----------------------------------------------------------------
/** 한 번 쓸고 지나가는 데 걸리는 시간(ms) */
const SWEEP_DURATION = 1200
/** 양끝 투명 → 가운데 밝음. 회색 박스 위를 지나는 하이라이트 밴드 (@repo/design-token) */
const HIGHLIGHT_COLORS = gradientColors.skeletonShimmer

interface ShimmerBoxProps extends Omit<ViewProps, 'style'> {
  width?: number | string
  height: number
  className?: string
}

/**
 * 회색 base 박스 + 그 위를 가로지르는 하이라이트 밴드.
 * 너비를 `onLayout` 으로 측정해 `translateX` 범위를 잡으므로
 * 고정 px·`'100%'`·퍼센트 너비 모두 동작한다.
 */
const ShimmerBox = ({ width, height, className, ...props }: ShimmerBoxProps) => {
  const [boxWidth, setBoxWidth] = useState(0)
  const progress = useRef(new Animated.Value(0)).current

  useEffect(() => {
    if (boxWidth === 0) return
    const animation = Animated.loop(
      Animated.timing(progress, {
        toValue: 1,
        duration: SWEEP_DURATION,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    )
    animation.start()
    return () => animation.stop()
  }, [boxWidth, progress])

  // -boxWidth(왼쪽 밖) → boxWidth(오른쪽 밖). 양끝은 투명이라 루프 리셋이 보이지 않음.
  const translateX = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-boxWidth, boxWidth],
  })

  return (
    <View
      onLayout={(e) => setBoxWidth(e.nativeEvent.layout.width)}
      style={{ width: width as number | undefined, height }}
      className={cn('overflow-hidden rounded-md bg-disabled', className)}
      {...(props as object)}
    >
      {boxWidth > 0 && (
        <Animated.View
          style={[StyleSheet.absoluteFill, { transform: [{ translateX }] }]}
        >
          <LinearGradient
            colors={HIGHLIGHT_COLORS}
            start={{ x: 0, y: 0.5 }}
            end={{ x: 1, y: 0.5 }}
            style={{ flex: 1, width: boxWidth }}
          />
        </Animated.View>
      )}
    </View>
  )
}

ShimmerBox.displayName = 'ShimmerBox'

// ----------------------------------------------------------------
// SkeletonRect — 사각형 스켈레톤 (카드, 이미지 영역 등)
// ----------------------------------------------------------------
interface SkeletonRectProps extends Omit<ViewProps, 'style'> {
  /** 너비 (숫자: dp, 문자열: '100%' 등) */
  width?: number | string
  /** 높이 (숫자: dp) */
  height?: number
  /** 추가 className */
  className?: string
}

export const SkeletonRect = ({
  width,
  height = 16,
  className,
  ...props
}: SkeletonRectProps) => (
  <ShimmerBox width={width} height={height} className={className} {...props} />
)

SkeletonRect.displayName = 'SkeletonRect'

// ----------------------------------------------------------------
// SkeletonText — 텍스트 줄 스켈레톤
// ----------------------------------------------------------------
interface SkeletonTextProps {
  /**
   * 줄 수 (기본: 1)
   */
  lines?: number
  /**
   * 마지막 줄 너비 비율 (0~1, 기본: 0.6)
   * 마지막 줄은 보통 짧게 표시
   */
  lastLineRatio?: number
  /**
   * 줄 높이 (dp, 기본: 14)
   */
  lineHeight?: number
  /**
   * 줄 간격 (dp, 기본: 8)
   */
  gap?: number
  /**
   * 추가 컨테이너 className
   */
  className?: string
}

export const SkeletonText = ({
  lines = 1,
  lastLineRatio = 0.6,
  lineHeight = 14,
  gap = 8,
  className,
}: SkeletonTextProps) => (
  <View className={cn('flex-col', className)} style={{ gap }}>
    {Array.from({ length: lines }).map((_, i) => {
      const isLast = i === lines - 1 && lines > 1
      return (
        <ShimmerBox
          key={`line-${i}`}
          width={isLast ? `${lastLineRatio * 100}%` : '100%'}
          height={lineHeight}
          className="rounded-sm"
        />
      )
    })}
  </View>
)

SkeletonText.displayName = 'SkeletonText'

// ----------------------------------------------------------------
// SkeletonFillList — 측정된 높이를 가득 채우도록 아이템 개수를 계산해 렌더
// (스켈레톤 리스트는 화면을 꽉 채워야 한다 — 고정 개수 금지)
// ----------------------------------------------------------------
interface SkeletonFillListProps {
  /** 아이템 1개 높이(dp) — 개수 계산 기준 */
  itemHeight: number
  /** 아이템 간격(dp, 기본 12) */
  gap?: number
  /** key 를 받아 아이템(SkeletonRect 등)을 반환하는 렌더러 */
  renderItem: (key: string) => ReactNode
  /** 컨테이너 className (가로 패딩 등) */
  className?: string
}

export const SkeletonFillList = ({
  itemHeight,
  gap = 12,
  renderItem,
  className,
}: SkeletonFillListProps) => {
  const [count, setCount] = useState(0)

  const handleLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height
    // 컨테이너 높이를 넘치도록 ceil → overflow-hidden 으로 마지막 아이템을 잘라 끝까지 채움
    const next = Math.max(1, Math.ceil((h + gap) / (itemHeight + gap)))
    setCount((prev) => (prev === next ? prev : next))
  }

  return (
    <View className={cn('flex-1 overflow-hidden', className)} style={{ gap }} onLayout={handleLayout}>
      {Array.from({ length: count }).map((_, i) => renderItem(`fill-${i}`))}
    </View>
  )
}

SkeletonFillList.displayName = 'SkeletonFillList'
