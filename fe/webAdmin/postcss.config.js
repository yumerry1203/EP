/**
 * PostCSS 설정 (Tailwind v3용)
 * - tailwindcss: Tailwind CSS 처리. 디자인 토큰·테마는 tailwind.config.js의 design-token preset에서 적용.
 * - autoprefixer: 벤더 프리픽스 자동 추가.
 *
 * design-token(디자인 토큰 모듈)은 tailwind.config.js의 presets: [designTokenPreset]으로만 연동.
 * RN+Expo 앱은 동일 design-token을 JS/TS 테마로 사용하며, PostCSS는 웹 빌드 전용이므로 여기에는 추가하지 않음.
 */
export default {
  plugins: {
    tailwindcss: {},
    autoprefixer: {},
  },
}

