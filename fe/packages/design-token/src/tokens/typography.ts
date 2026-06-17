/**
 * 타이포그래피 토큰 (플랫폼 중립)
 *
 * 값: 디자인 px 기준
 * - Web(preset.js):          ÷16 → rem (브라우저 기본 16px 기준)
 * - Native(preset.native.js): px 그대로 사용
 */

export const fontWeight = {
  regular: 400,
  medium: 500,
  semibold: 600,
  bold: 700,
} as const

/**
 * 타이포그래피 스타일
 *
 * 각 스타일은 { fontSize(px), lineHeight(px), fontWeight } 형태
 * - Web preset.js: ÷16 → rem 변환 후 Tailwind fontSize 배열로 주입
 * - Native preset.native.js: px 그대로 NativeWind에 주입 (fontWeight는 text.tsx StyleSheet가 처리)
 */
export const typography = {
  // Title
  'title-1': { fontSize: 32, lineHeight: 46, fontWeight: fontWeight.semibold },
  'title-2': { fontSize: 32, lineHeight: 46, fontWeight: fontWeight.medium },
  'title-3': { fontSize: 24, lineHeight: 32, fontWeight: fontWeight.semibold },
  'title-4': { fontSize: 20, lineHeight: 30, fontWeight: fontWeight.semibold },
  'title-5': { fontSize: 20, lineHeight: 30, fontWeight: fontWeight.medium },
  'title-6': { fontSize: 18, lineHeight: 28, fontWeight: fontWeight.semibold },
  'title-7': { fontSize: 18, lineHeight: 28, fontWeight: fontWeight.medium },
  'title-8': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.semibold },

  // Mobile (app text-m-1 ~ text-m-12)
  'm-1': { fontSize: 26, lineHeight: 38, fontWeight: fontWeight.semibold },
  'm-2': { fontSize: 20, lineHeight: 30, fontWeight: fontWeight.semibold },
  'm-3': { fontSize: 20, lineHeight: 30, fontWeight: fontWeight.medium },
  'm-4': { fontSize: 18, lineHeight: 28, fontWeight: fontWeight.semibold },
  'm-5': { fontSize: 18, lineHeight: 28, fontWeight: fontWeight.medium },
  'm-6': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.semibold },
  'm-7': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.medium },
  'm-8': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.regular },
  'm-9': { fontSize: 14, lineHeight: 24, fontWeight: fontWeight.semibold },
  'm-10': { fontSize: 14, lineHeight: 24, fontWeight: fontWeight.medium },
  'm-11': { fontSize: 14, lineHeight: 24, fontWeight: fontWeight.regular },
  'm-12': { fontSize: 12, lineHeight: 20, fontWeight: fontWeight.regular },

  // Body
  'body-1': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.medium },
  'body-2': { fontSize: 16, lineHeight: 28, fontWeight: fontWeight.regular },
  'body-3': { fontSize: 14, lineHeight: 20, fontWeight: fontWeight.semibold },
  'body-4': { fontSize: 14, lineHeight: 20, fontWeight: fontWeight.medium },
  'body-5': { fontSize: 14, lineHeight: 20, fontWeight: fontWeight.regular },
  'body-6': { fontSize: 12, lineHeight: 20, fontWeight: fontWeight.semibold },
  'body-7': { fontSize: 12, lineHeight: 20, fontWeight: fontWeight.medium },
  'body-8': { fontSize: 12, lineHeight: 20, fontWeight: fontWeight.regular },
} as const

export type Typography = typeof typography
export type TypographyKey = keyof Typography
