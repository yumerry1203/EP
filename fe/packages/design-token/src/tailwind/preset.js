/**
 * @repo/design-token Tailwind 프리셋 (Web)
 *
 * tokens → preset 직접 연결 (CSS 변수/빌드 스크립트 없음)
 * webAdmin 사용. appUser(moggoji)는 preset.native.js 사용.
 *
 * 사용법:
 * ```js
 * import preset from './design-token/src/tailwind/preset.js'
 * export default { presets: [preset], content: [...] }
 * ```
 */

import { colors, gradients } from '../tokens/colors.ts'
import { borderRadius } from '../tokens/radius.ts'
import { zIndex } from '../tokens/zIndex.ts'
import { typography } from '../tokens/typography.ts'
import { shadow } from '../tokens/shadow.ts'

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: ['class'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Pretendard', '-apple-system', 'BlinkMacSystemFont', 'system-ui', 'Roboto', 'sans-serif'],
      },
      // typography tokens → fontSize (px → rem, 브라우저 기본 16px 기준)
      fontSize: Object.fromEntries(
        Object.entries(typography).map(([key, { fontSize, lineHeight, fontWeight }]) => [
          key,
          [`${fontSize / 16}rem`, { lineHeight: `${lineHeight / 16}rem`, fontWeight: String(fontWeight) }],
        ])
      ),
      // spacing: 표준 Tailwind 스케일 사용 (override 없음)
      // 1 unit = 0.25rem = 4px (web/native 동일)
      // mt-4=16px, mt-8=32px, px-6=24px
      borderRadius: Object.fromEntries(
        Object.entries(borderRadius).map(([k, v]) => [
          k,
          v === 9999 ? '9999px' : v === 0 ? '0' : `${v}px`,
        ])
      ),
      boxShadow: Object.fromEntries(
        Object.entries(shadow).map(([k, v]) => [k, v.web])
      ),
      zIndex,
      colors: {
        background: colors.background,
        foreground: colors.foreground,
        'foreground-overlay': colors.foregroundOverlay,
        primary: {
          DEFAULT: colors.primary.DEFAULT,
          gradient: gradients.primary, // Web 전용 — appUser(NativeWind)에서 bg-primary-gradient 사용 불가
          foreground: colors.primary.foreground,
          10: colors.primary[10],
          20: colors.primary[20],
          60: colors.primary[60],
          50: colors.primary[50],
          70: colors.primary[70],
          80: colors.primary[80],
          100: colors.primary[100],
        },
        secondary: {
          DEFAULT: colors.secondary.DEFAULT,
          foreground: colors.secondary.foreground,
          border: colors.secondary.foreground, // Web 전용 — appUser에 border-secondary-border 없음
          10: colors.secondary[10],
        },
        // common: "검정 테두리 아웃라인" 버튼/배지 전용 토큰 (border-dark 계열)
        // bg-common = #1A1A1A, text-common-foreground = #1A1A1A, border-common-border = #1A1A1A
        common: {
          DEFAULT: colors.borderDark,
          foreground: colors.foreground,
          border: colors.borderDark,
        },
        gray: colors.gray,
        muted: {
          DEFAULT: colors.muted,
          foreground: colors.mutedForeground,
        },
        accent: {
          DEFAULT: colors.accent,
          foreground: colors.accentForeground,
        },
        // danger.DEFAULT = 에러/위험 색, danger.foreground = 에러 위 텍스트 (bg-danger text-danger-foreground)
        danger: colors.danger,
        disabled: colors.disabled,
        border: colors.border,
        'border-dark': colors.borderDark,
        line: colors.line,
        input: colors.input,
        // ring: 포커스 링 색상. shadcn `ring-ring`·`focus-visible:ring` 이 브랜드 primary 를 쓰도록 정의
        // (미정의 시 Tailwind 기본 ring-color blue-500 으로 폴백 — DT-1). Web 전용(webAdmin preset.js).
        ring: colors.primary.DEFAULT,
        'chrome-divider': colors.chromeDivider,
        // point: preset.native.js와 동일한 중첩 구조로 통일 (bg-point-success, bg-point-navy, bg-point-gray)
        point: colors.point,
      },
      keyframes: {
        'accordion-down': {
          from: { height: '0' },
          to: { height: 'var(--radix-accordion-content-height)' },
        },
        'accordion-up': {
          from: { height: 'var(--radix-accordion-content-height)' },
          to: { height: '0' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
      },
    },
  },
  plugins: [
    ({ addUtilities }) => {
      addUtilities({
        '.bg-primary-gradient': {
          position: 'relative',
          backgroundImage: gradients.primary,
          '&::before': {
            content: '""',
            position: 'absolute',
            inset: '0',
            backgroundColor: colors.primary[50],
            opacity: '0',
            transition: 'opacity 0.2s ease-in-out',
            borderRadius: 'inherit',
            zIndex: '-1',
          },
          '&:hover:not(:disabled)::before': { opacity: '1' },
          '&:disabled': {
            backgroundImage: 'none',
            backgroundColor: colors.disabled.DEFAULT,
          },
        },
        '.border-primary-gradient': {
          border: '2px solid transparent',
          background: `linear-gradient(${colors.background}, ${colors.background}) padding-box, ${gradients.primary} border-box`,
          backgroundClip: 'padding-box, border-box',
        },
        '.text-primary-gradient': {
          backgroundImage: gradients.primary,
          WebkitBackgroundClip: 'text',
          backgroundClip: 'text',
          color: 'transparent',
        },
        '.scrollbar-gutter-stable': { scrollbarGutter: 'stable' },
      })
    },
  ],
}
