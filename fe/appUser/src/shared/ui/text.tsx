/**
 * AppText - Pretendard 폰트 (variant 방식)
 *
 * NativeWind theme.extend.fontSize가 RN Web에서 미적용되므로,
 * variant로 StyleSheet 기반 타이포그래피 적용 (design-token tokens)
 *
 * 사용법:
 *   <Text variant="m-8" className="text-gray-2">본문</Text>
 *   <Text variant="title-5" className="text-foreground flex-1">제목</Text>
 */
import type { TypographyKey } from '@repo/design-token/tokens'
import { typography } from '@repo/design-token/tokens'
import * as React from 'react'
import { Platform, StyleSheet, Text as RNText, type TextProps } from 'react-native'

const FONT_FAMILY = {
  400: 'Pretendard-Regular',
  500: 'Pretendard-Medium',
  600: 'Pretendard-SemiBold',
  700: 'Pretendard-Bold',
} as const

const isWeb = Platform.OS === 'web'

const typographyStyles = StyleSheet.create(
  Object.fromEntries(
    (Object.entries(typography) as [TypographyKey, (typeof typography)[TypographyKey]][]
    ).map(([key, { fontSize, lineHeight, fontWeight }]) => [
      key,
      {
        fontSize,
        lineHeight,
        fontFamily: FONT_FAMILY[fontWeight as keyof typeof FONT_FAMILY],
        // Web: fontWeight 명시 필요 (브라우저 기본 400 방지)
        // Native: fontFamily만으로 충분, fontWeight 추가 시 Android synthetic bold 이중 적용 위험
        ...(isWeb && { fontWeight: String(fontWeight) as '400' | '500' | '600' | '700' }),
      },
    ])
  ) as Record<TypographyKey, { fontSize: number; lineHeight: number; fontFamily: string }>
)

export interface TextPropsWithVariant extends TextProps {
  variant?: TypographyKey
}

export const Text = React.forwardRef<RNText, TextPropsWithVariant>(
  ({ variant, className, style, ...props }, ref) => (
    <RNText
      ref={ref}
      className={className}
      style={[variant ? typographyStyles[variant] : undefined, style]}
      {...props}
    />
  )
)

Text.displayName = 'Text'
