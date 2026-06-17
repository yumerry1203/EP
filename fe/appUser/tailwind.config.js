/**
 * moggoji Tailwind 설정
 *
 * design-token preset.native.cjs가 colors/spacing/typography/borderRadius/zIndex를 처리.
 * NativeWind preset과 함께 사용.
 */
module.exports = {
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [
    require('nativewind/preset'),
    require('@repo/design-token/tailwind/preset.native.cjs'),
  ],
}
