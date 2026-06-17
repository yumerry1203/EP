// SVGO config for react-native-svg-transformer
// 웹에서 SVG linearGradient ID 충돌 방지:
// cleanupIds가 모든 ID를 a,b,c로 단축 → 여러 SVG가 동시 렌더 시 충돌
// prefixIds로 파일별 고유 prefix를 붙여 해결
module.exports = {
  plugins: [
    {
      name: 'preset-default',
      params: {
        overrides: {
          cleanupIds: false,
        },
      },
    },
    'prefixIds',
  ],
}
