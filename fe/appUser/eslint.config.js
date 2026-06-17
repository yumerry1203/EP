// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');
const simpleImportSort = require('eslint-plugin-simple-import-sort');

// ---------------------------------------------------------------------------
// 공용 패턴
// ---------------------------------------------------------------------------

const BARREL_PATTERNS = [
  {
    group: ['@/features/*/index', '@/features/*/index.ts', '@/features/*/*/index', '@/features/*/*/index.ts'],
    message: '[FSD] features barrel import 금지. 직접 파일 경로로 import하세요. (예: @/features/auth/useLogin)',
  },
  {
    group: ['@/entities/*/index', '@/entities/*/index.ts', '@/entities/*/*/index', '@/entities/*/*/index.ts'],
    message: '[FSD] entities barrel import 금지. 직접 파일 경로로 import하세요. (예: @/entities/event/types)',
  },
]

const ENTITY_DOMAINS = ['event', 'noti', 'user']

// ---------------------------------------------------------------------------
// Config
// ---------------------------------------------------------------------------

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', '.expo/**'],
  },
  {
    files: ['jest.setup.js', '**/*.test.{ts,tsx}', '**/__tests__/**'],
    languageOptions: {
      globals: require('globals').jest,
    },
  },
  // Node.js 환경 (app.config.js, metro.config.js)
  {
    files: ['app.config.js', 'metro.config.js'],
    languageOptions: {
      globals: require('globals').node,
    },
  },
  {
    files: ['**/*.{ts,tsx}'],
    plugins: { 'simple-import-sort': simpleImportSort },
    rules: {
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      // 화살표 함수 전용 (CLAUDE §코드 컨벤션) — 함수 선언문 금지 (named function expression 은 허용)
      'func-style': ['error', 'expression'],
      // console.log·debug 금지 (CLAUDE, __DEV__ 가드 로깅은 warn/error/info 로) — 인프라 로깅은 warn/error/info 만
      'no-console': ['error', { allow: ['warn', 'error', 'info'] }],
    },
  },

  // 🚫 features/entities barrel(index.ts) import 금지
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: [...BARREL_PATTERNS] }],
    },
  },

  // 🚫 FSD: shared 레이어는 features/entities를 참조할 수 없습니다
  // (barrel 패턴도 함께 포함 — flat config에서 동일 rule은 마지막 config만 적용)
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...BARREL_PATTERNS,
          { group: ['@/features/**', '@/entities/**'], message: '[FSD] shared 레이어는 features/entities를 import할 수 없습니다.' },
        ],
      }],
    },
  },

  // 🚫 FSD: entities 레이어는 features를 참조할 수 없습니다
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...BARREL_PATTERNS,
          { group: ['@/features/**'], message: '[FSD] entities 레이어는 features를 import할 수 없습니다.' },
        ],
      }],
    },
  },

  // 🚫 entities 수평 import 금지 (entities/A → entities/B 다른 도메인 import 금지)
  // (barrel + entities layer 패턴도 함께 포함)
  //
  // 예외: `entities/user` 는 base 도메인 — 인증 컨텍스트(userContext)·역할(role)·성별 옵션 등은
  //       다른 entities(event 등) 에서 운영자 분기·표시에 사용한다. 다른 entities → user 는 허용,
  //       반대 방향(user → event 등)은 여전히 금지.
  ...(ENTITY_DOMAINS.map((domain) => ({
    files: [`src/entities/${domain}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...BARREL_PATTERNS,
          { group: ['@/features/**'], message: '[FSD] entities 레이어는 features를 import할 수 없습니다.' },
          {
            group: ENTITY_DOMAINS
              .filter((d) => d !== domain && d !== 'user')
              .map((d) => `@/entities/${d}/**`),
            message: `[FSD] entities/${domain}는 다른 entities 도메인을 import할 수 없습니다 (entities/user 는 base 도메인 예외).`,
          },
        ],
      }],
    },
  }))),
]);
