import { useId, useState } from 'react'
import { StyleSheet, Text as RNText, View } from 'react-native'
import Svg, { Defs, LinearGradient, Stop, Text as SvgText } from 'react-native-svg'

export interface GradientTextProps {
  /** 표시할 텍스트 */
  text: string
  /** 폰트 크기 (예: m-1 = 26) */
  fontSize: number
  /** 라인 높이 (생략 시 fontSize * 1.5) */
  lineHeight?: number
  /** Pretendard TTF 파일명 그대로 (예: 'Pretendard-SemiBold') */
  fontFamily?: string
  /** 그라데이션 시작·끝 색 (기본: brand mint→cyan) */
  colors?: readonly [string, string]
}

/**
 * SVG 기반 그라데이션 텍스트.
 *
 * - 인라인 텍스트 흐름에 같이 배치할 수 있도록 hidden RN Text 로 자체 width 측정
 * - Pretendard 등 expo-font 로 임베드된 TTF 의 파일명을 SVG fontFamily 에 직접 지정
 * - New Architecture 호환 (react-native-svg)
 *
 * @example
 * <GradientText text="홍길동" fontSize={26} lineHeight={38} fontFamily="Pretendard-SemiBold" />
 */
export const GradientText = ({
  text,
  fontSize,
  lineHeight,
  fontFamily = 'Pretendard-SemiBold',
  colors = ['#19D297', '#0DC2F4'],
}: GradientTextProps) => {
  const [width, setWidth] = useState(0)
  const effectiveHeight = lineHeight ?? Math.round(fontSize * 1.5)
  // 베이스라인 근사: 폰트 ascender 가 line box 의 약 85% 위치 → 이 정도면 surrounding RN Text 와 정렬됨
  const baselineY = (effectiveHeight + fontSize) / 2 - fontSize * 0.15

  // 동일 화면에 여러 인스턴스가 있을 때 id 충돌 방지
  const rawId = useId()
  const gradientId = `gtxt-${rawId.replace(/[^a-zA-Z0-9]/g, '')}`

  return (
    <View style={{ width, height: effectiveHeight }}>
      {/*
        hidden RN Text — width 측정 전용.
        실제 폰트 metric 으로 측정해야 SVG width 와 일치하므로 변환 후 `@/shared/ui/text` 의 Text
        대신 react-native 의 Text 를 직접 사용한다. variant·className 적용이 아닌 측정만 수행하므로
        NativeWind 강제 규칙(§NativeWind §2)의 예외 적용 — 화면에 렌더되지 않음(opacity: 0).
      */}
      <RNText
        onLayout={(e) => setWidth(e.nativeEvent.layout.width)}
        style={{
          fontSize,
          fontFamily,
          opacity: 0,
          position: 'absolute',
        }}
      >
        {text}
      </RNText>
      {width > 0 && (
        <Svg width={width} height={effectiveHeight} style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={gradientId} x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={colors[0]} />
              <Stop offset="1" stopColor={colors[1]} />
            </LinearGradient>
          </Defs>
          <SvgText
            fill={`url(#${gradientId})`}
            fontSize={fontSize}
            fontFamily={fontFamily}
            x="0"
            y={baselineY}
          >
            {text}
          </SvgText>
        </Svg>
      )}
    </View>
  )
}

GradientText.displayName = 'GradientText'
