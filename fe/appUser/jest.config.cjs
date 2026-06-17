/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.{test,spec}.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // jest-expo + pnpm 환경 호환: jest-expo preset 의 setup 이 react-native NativeModules 를 require 할 때
  // `global.__fbBatchedBridgeConfig is not set` invariant 및 TurboModule `SourceCode` 미발견 invariant 회피.
  // jest `globals` 는 모든 setupFiles 보다 먼저 적용된다.
  globals: {
    __fbBatchedBridgeConfig: { remoteModuleConfig: [], localModulesConfig: [] },
    __turboModuleProxy: () => ({ getConstants: () => ({}), scriptURL: () => '' }),
  },
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@repo/api$': '<rootDir>/../packages/api/src/index.ts',
    '^@repo/api/(.*)$': '<rootDir>/../packages/api/src/modules/$1',
    '^@repo/common-code$': '<rootDir>/../packages/common-code/src/index.ts',
    '^@repo/common-code/(.*)$': '<rootDir>/../packages/common-code/src/$1',
    '^@repo/design-token$': '<rootDir>/../packages/design-token/src/index.ts',
    '^@repo/design-token/(.*)$': '<rootDir>/../packages/design-token/src/$1',
  },
  // pnpm 모노레포 대응:
  // - 경로 구분자는 Windows `\` + POSIX `/` 양쪽 지원 (`[/\\\\]`)
  // - 패키지 이름 뒤 `[^/\\\\]*` 로 prefix-match (`expo-modules-core`, `react-native-svg`, `@react-native-community` 등)
  // - pnpm의 `.pnpm/<pkg>@<ver>/node_modules/<pkg>` 경로는 inner `node_modules\` 레벨에서 매칭 (outer는 `.pnpm\` 때문에 실패, inner에서 패키지명 판정)
  transformIgnorePatterns: [
    'node_modules[/\\\\](?!(?:\\.pnpm|jest-expo[^/\\\\]*|(jest-)?react-native[^/\\\\]*|@react-native[^/\\\\]*|@testing-library[/\\\\]react-native|expo[^/\\\\]*|@expo[^/\\\\]*|react-navigation[^/\\\\]*|@react-navigation[^/\\\\]*|native-base|nativewind|axios)[/\\\\])',
  ],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/*.config.*',
    '!**/__tests__/**',
    '!node_modules/**',
  ],
  coverageProvider: 'v8',
  coverageReporters: ['text', 'html', 'lcov'],
  coverageThreshold: {
    global: {
      branches: 70,
      functions: 70,
      lines: 70,
    },
  },
}
