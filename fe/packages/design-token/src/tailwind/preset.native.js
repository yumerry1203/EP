/**
 * @repo/design-token Tailwind 프리셋 (React Native / NativeWind)
 *
 * preset.js(Web)와 달리 px 단위 그대로 사용.
 * typography fontWeight는 text.tsx StyleSheet가 처리하므로 여기서는 제외.
 *
 * 사용법 (appUser Metro 는 dist CJS 산출물을 require — 이 src 파일을 직접 import 하지 않는다):
 * ```js
 * // tailwind.config.js
 * module.exports = {
 *   presets: [
 *     require('nativewind/preset'),
 *     require('@repo/design-token/tailwind/preset.native.cjs'),
 *   ],
 *   content: [...],
 * }
 * ```
 * 토큰을 라이브 편집하는 세션은 dist 가 최신이어야 하므로 `pnpm build:common` 또는 `build:watch` 병행.
 *
 * spacing: 표준 Tailwind 스케일 사용 (override 없음)
 * 1 unit = 4px — mt-8=32px, px-6=24px, gap-4=16px (web/native 동일)
 */

import { colors } from '../tokens/colors.ts'
import { borderRadius } from '../tokens/radius.ts'
import { zIndex } from '../tokens/zIndex.ts'
import { typography } from '../tokens/typography.ts'

/** @type {import('tailwindcss').Config} */
export default {
  theme: {
    extend: {
      // Web 전용 색상 키 (appUser에 없는 것): primary.gradient, secondary.border
      // point 색상: 키 구조 달라도 클래스명 동일 (bg-point-success 양쪽 동작)
      // RN 폰트: TTF 파일명으로 매핑 (fontWeight는 text.tsx variant에서 처리)
      fontFamily: {
        sans: ['Pretendard-Regular'],
        medium: ['Pretendard-Medium'],
        semibold: ['Pretendard-SemiBold'],
        bold: ['Pretendard-Bold'],
      },
      // typography → px 그대로 (NativeWind는 px 단위 사용)
      fontSize: Object.fromEntries(
        Object.entries(typography).map(([key, { fontSize, lineHeight }]) => [
          key,
          [`${fontSize}px`, { lineHeight: `${lineHeight}px` }],
        ])
      ),
      // spacing: 표준 Tailwind 스케일 사용 (NativeWind 기본 처리)
      // 커스텀 override 없음 → mt-8 = 2rem = 32dp (표준 Tailwind와 동일)
      borderRadius: Object.fromEntries(
        Object.entries(borderRadius).map(([k, v]) => [
          k,
          v === 9999 ? 9999 : v,
        ])
      ),
      zIndex,
      colors: {
        background: colors.background,
        foreground: colors.foreground,
        'foreground-overlay': colors.foregroundOverlay,
        primary: {
          DEFAULT: colors.primary.DEFAULT,
          foreground: colors.primary.foreground,
          10: colors.primary[10],
          20: colors.primary[20],
          50: colors.primary[50],
          60: colors.primary[60],
          70: colors.primary[70],
          80: colors.primary[80],
          100: colors.primary[100],
        },
        secondary: {
          DEFAULT: colors.secondary.DEFAULT,
          foreground: colors.secondary.foreground,
          10: colors.secondary[10],
        },
        gray: colors.gray,
        danger: colors.danger,
        muted: {
          DEFAULT: colors.muted,
          foreground: colors.mutedForeground,
        },
        accent: {
          DEFAULT: colors.accent,
          foreground: colors.accentForeground,
        },
        border: colors.border,
        'border-dark': colors.borderDark,
        line: colors.line,
        input: colors.input,
        'chrome-divider': colors.chromeDivider,
        // common: "검정 테두리 아웃라인" 버튼/배지 전용 토큰 (border-dark 계열)
        common: {
          DEFAULT: colors.borderDark,
          foreground: colors.foreground,
          border: colors.borderDark,
        },
        disabled: colors.disabled,
        point: colors.point,
      },
    },
  },
  plugins: [],
}
