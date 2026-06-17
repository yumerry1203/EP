import { colors } from '@repo/design-token/tokens'
import designTokenPreset from '@repo/design-token/tailwind/preset.js'

/** @type {import('tailwindcss').Config} */
export default {
  // design-token 프리셋 사용 (공통 설정)
  presets: [designTokenPreset],
  
  // 프로젝트별 content 경로
  content: [
    './index.html',
    './src/app/**/*.{js,ts,jsx,tsx}',
    './src/routes/**/*.{js,ts,jsx,tsx,html}',
    './src/widgets/**/*.{js,ts,jsx,tsx}',
    './src/features/**/*.{js,ts,jsx,tsx}',
    './src/entities/**/*.{js,ts,jsx,tsx}',
    './src/shared/**/*.{js,ts,jsx,tsx}',
  ],
  
  // webAdmin 전용 확장 (필요시)
  theme: {
    extend: {
      colors: {
        // preset에 없는 webAdmin 전용 색상만 선언
        'point-gray-hover': colors.gray[1],
      },
    },
  },
  
  // 추가 플러그인
  plugins: [
    require('tailwindcss-animate'),
  ],
}

