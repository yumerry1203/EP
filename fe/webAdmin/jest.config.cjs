/** @type {import('jest').Config} */
module.exports = {
  testEnvironment: 'jsdom',
  extensionsToTreatAsEsm: ['.ts', '.tsx'],
  roots: ['<rootDir>/src'],
  testMatch: ['**/*.{test,spec}.{ts,tsx}'],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': '<rootDir>/jest.css.mock.js',
    // 테스트 환경에서 React 단일 인스턴스 강제 — Zustand/TanStack Query 번들 React(19.2.0)가
    // 워크스페이스 React(19.2.5)와 별도 인스턴스로 존재해 hook dispatcher 충돌 방지
    '^react$': '<rootDir>/../node_modules/react',
    '^react-dom$': '<rootDir>/../node_modules/react-dom',
    '^react-dom/client$': '<rootDir>/../node_modules/react-dom/client',
    '^react/jsx-runtime$': '<rootDir>/../node_modules/react/jsx-runtime',
    '^@/(.*)$': '<rootDir>/src/$1',
    '^@/features/(.*)$': '<rootDir>/src/features/$1',
    '^@/app/(.*)$': '<rootDir>/src/app/$1',
    '^@/shared/(.*)$': '<rootDir>/src/shared/$1',
    '^@/entities/(.*)$': '<rootDir>/src/entities/$1',
    '^@/widgets/(.*)$': '<rootDir>/src/widgets/$1',
    '^@repo/api$': '<rootDir>/../packages/api/src/index.ts',
    '^@repo/api/(.*)$': '<rootDir>/../packages/api/src/modules/$1',
    '^@repo/common-code$': '<rootDir>/../packages/common-code/src/index.ts',
    '^@repo/common-code/(.*)$': '<rootDir>/../packages/common-code/src/$1',
    '^@repo/design-token$': '<rootDir>/../packages/design-token/src/index.ts',
    '^@repo/design-token/(.*)$': '<rootDir>/../packages/design-token/src/$1',
    '^@repo/icons$': '<rootDir>/../packages/icons/src/index.ts',
    '^@repo/icons/(.*)$': '<rootDir>/../packages/icons/src/$1',
    // Vite svgr 로 컴포넌트화되는 SVG — Jest 는 Vite 플러그인 미사용이라 React 컴포넌트 mock 으로 대체
    '\\.svg$': '<rootDir>/jest.svg.mock.js',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        useESM: true,
        tsconfig: 'tsconfig.jest.json',
        diagnostics: { ignoreCodes: [151002] },
      },
    ],
  },
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!**/*.d.ts',
    '!**/*.config.*',
    '!node_modules/**',
  ],
  coverageProvider: 'v8',
  coverageReporters: ['text', 'html', 'lcov'],
  coverageThreshold: {
    global: {
      statements: 70,
      branches: 70,
      functions: 70,
      lines: 70,
    },
  },
}
