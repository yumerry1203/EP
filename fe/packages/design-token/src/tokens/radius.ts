/**
 * border radius 토큰
 */
export const borderRadius = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 12,
  xl: 16,
  /** 행사 카드 등 (Figma 20px) */
  card: 20,
  '2xl': 24,
  '3xl': 32,
  full: 9999,
} as const

export type BorderRadius = typeof borderRadius
