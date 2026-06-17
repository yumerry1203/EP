/**
 * 색상 토큰 (플랫폼 중립)
 *
 * - Web: preset.js가 Tailwind colors에 직접 주입
 * - RN: preset.native.cjs(dist) → NativeWind, 또는 theme.ts에서 직접 참조
 */

// Gray Primitive — SSOT. semantic 토큰(mutedForeground 등)이 이 값을 참조
const grayScale = {
  1: '#999999', // 가장 밝음 — 라벨, 보조 텍스트
  2: '#666666', // 본문 보조
  3: '#444444', // 본문
  4: '#1A1A1A', // 가장 어두움 — 강조
} as const

/** DataGrid 행 호버 밑줄 — hex + 그라데이션 끝 rgba(…,0)용 RGB 채널  */
const dataGridRowHoverUnderlineSpec = {
  hex: '#F4F4F4',
  rgbChannel: '244, 244, 244',
} as const

/** 탭바 상단선 등 공용 표면 (Figma #EAECF0) */
const CHROME_SURFACE = '#EAECF0' as const

export const colors = {
  // Base
  background: '#FFFFFF',
  foreground: '#1A1A1A',

  // Primary (Green) — tint 스케일: 10(최연) ~ 100(원색)
  // primary-100 == primary.DEFAULT (동일 hex) — 의도적 설계 (tint 100% = 원색)
  primary: {
    DEFAULT: '#11C5A7',
    foreground: '#FFFFFF',
    10: '#EFFAF9',
    20: '#CFF3ED',
    50: '#87E1D2',
    60: '#70DCCA',
    70: '#59D7C2',
    80: '#41D1B9',
    100: '#11C5A7',
  },

  // Secondary (Blue)
  secondary: {
    DEFAULT: '#00AFDF',
    foreground: '#FFFFFF',
    10: '#EBFBFF',
  },

  // Gray Scale — 1(가장 밝음) ~ 4(가장 어두움), 현업 관례(Tailwind/Material 등) 준수
  gray: grayScale,

  // Semantic
  danger: {
    DEFAULT: '#FF453A',
    foreground: '#FFFFFF', // 에러/위험 배경 위 텍스트/아이콘 색상
  },
  muted: '#F6F8F9',
  mutedForeground: grayScale[2], // SSOT: grayScale[2] 참조 — 수정 시 grayScale만 변경하면 됨
  accent: '#E8EDF3',
  accentForeground: '#1A1D24', // webAdmin 사이드바/다크 영역 전경색 (디자이너 지정, near-black navy tint)

  // Border
  border: '#E2E8F0',
  borderDark: '#1A1A1A',
  line: '#EEEEEE', // app border-line, bg-line
  input: '#DDDDDD',
  /** 앱 크롬 — 바텀 탭 상단 구분선 등 */
  chromeDivider: CHROME_SURFACE,

  // Disabled
  disabled: {
    DEFAULT: '#F6F8F9',
    foreground: '#999999',
    foreground2: '#CCCCCC',
    background: CHROME_SURFACE,
  },

  // Point Colors
  point: {
    success: '#40E193',
    navy: '#1C274C',
    gray: '#B9C2CE',
    /** 스크롤바 thumb hover — gray보다 약 16% 어두운 blue-gray */
    grayHover: '#9AAAB8',
    /** 브랜드 그라디언트 end 시안 (PRIMARY_GRADIENT_STOPS[1]와 동일) — 배경 오버레이 등 */
    cyan: '#0DC2F4',
  },

  // Overlay (모달 딤, 플로팅 버튼 등)
  /** foreground 80% opacity — 모달 딤, 플로팅 오버레이 */
  foregroundOverlay: 'rgba(26, 26, 26, 0.80)',

  /**
   * DataGrid 행 호버 밑줄 그라데이션 시작색 (디자인 고정 — muted/line과 별도)
   * @see dataGridRowHoverUnderlineSpec — SSOT
   * @see gradients.dataGridRowHoverUnderline
   */
  dataGridRowHoverUnderline: dataGridRowHoverUnderlineSpec.hex,
} as const

/**
 * primary 그라디언트 stop (SSOT) — web CSS 문자열·RN 배열이 모두 이 값을 참조한다.
 */
const PRIMARY_GRADIENT_STOPS = ['#19D297', '#0DC2F4'] as const

/**
 * 그라디언트 (CSS 전용)
 */
export const gradients = {
  primary: `linear-gradient(90deg, ${PRIMARY_GRADIENT_STOPS[0]} 0%, ${PRIMARY_GRADIENT_STOPS[1]} 100%)`,
  dataGridRowHoverUnderline: `linear-gradient(90deg, ${dataGridRowHoverUnderlineSpec.hex} 0%, rgba(${dataGridRowHoverUnderlineSpec.rgbChannel}, 0) 67.86%)`,
} as const

/**
 * 그라디언트 색상 (RN용)
 */
export const gradientColors = {
  primary: PRIMARY_GRADIENT_STOPS,
  /** 스켈레톤 shimmer 하이라이트 — 양끝 투명 → 가운데 흰색 (회색 박스 위를 스윕) */
  skeletonShimmer: [
    'rgba(255, 255, 255, 0)',
    'rgba(255, 255, 255, 0.6)',
    'rgba(255, 255, 255, 0)',
  ] as const,
} as const

// 타입 export
export type Colors = typeof colors
export type Gradients = typeof gradients
