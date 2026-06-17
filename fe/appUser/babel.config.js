module.exports = (api) => {
  const isDev = api.env('development')
  api.cache.using(() => isDev)
  return {
    presets: [
      ['babel-preset-expo', { jsxImportSource: 'nativewind' }],
    ],
    plugins: [
      [
        'module-resolver',
        {
          root: ['./'],
          alias: {
            '@': './src',
            '@assets': './assets',
            // @repo/api/* subpath → wildcard regex (신규 모듈 추가 시 이 파일 수정 불필요)
            // 예: '@repo/api/auth' → '../packages/api/src/modules/auth'
            // 예: '@repo/api/event' → '../packages/api/src/modules/event'
            // 패턴 ^@repo/api/(.+) 는 슬래시 뒤 1자 이상을 요구하므로
            // '@repo/api'(슬래시 없음)는 이 패턴에 매칭되지 않음 → 아래 exact match로 처리
            '^@repo/api/(.+)': '../packages/api/src/modules/\\1',
            // @repo/api (root only — exact match)
            '^@repo/api$': '../packages/api/src',
            '@repo/common-code': '../packages/common-code/src',
            '@repo/design-token': '../packages/design-token/src',
            '^@repo/icons/(.+)': '../packages/icons/src/\\1',
            '^@repo/icons$': '../packages/icons/src',
          },
          extensions: ['.ios.js', '.android.js', '.js', '.jsx', '.ts', '.tsx', '.json'],
        },
      ],
      // 프로덕션 빌드에서 console.* 호출 자동 제거 (번들 크기 감소 + 로그 노출 방지)
      ...(!isDev ? ['transform-remove-console'] : []),
    ],
  }
}
