import js from '@eslint/js'
import globals from 'globals'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import simpleImportSort from 'eslint-plugin-simple-import-sort'
import tseslint from 'typescript-eslint'
import { defineConfig, globalIgnores } from 'eslint/config'

import {
  ENTITY_DOMAINS,
  RESTRICTED_ENTITY_DOMAINS,
} from './src/shared/constants/entity-domains.js'

// ─────────────────────────────────────────────────────────────────────────────
// Modified FSD 아키텍처 ESLint 규칙
//
// 레이어 의존성: routes → widgets → features → entities → shared
//
// ▌도메인 네스팅 구조
//   features/event/          ← 도메인 루트 (공개 API, cross-domain import 허용)
//     SelectEvent.tsx        ← 루트 flat (cross-domain 공유 UI — company/group/transport 등에서 사용)
//     EventSearchForm.tsx    ← 루트 flat (공개 API — transport 등 cross-domain import 허용)
//     selectEventColumns.tsx ← 루트 flat
//     types.ts               ← 루트 flat (공개 타입)
//     schedule/**            ← 서브도메인 (비공개 구현, cross-domain import 금지)
//     member/**
//   features/company/        ← 도메인 루트
//     company-list/**        ← 서브도메인
//     group/**               ← 서브도메인
//   features/transport/      ← 독립 도메인 (event/company 서브도메인 import 금지)
//   features/event/transport/ ← event 서브도메인 (형제 서브도메인 import 금지)
//
// ▌Import 정책
//   서브도메인 → 타 도메인 서브도메인  : ❌ ESLint 에러
//   서브도메인 → 타 도메인 루트 파일  : ✅ 허용 (도메인 루트 = 공개 API)
//   서브도메인 → 자 도메인 루트 파일  : ✅ 허용
//   서브도메인 → 형제 서브도메인      : ❌ ESLint 에러
//   도메인 루트 → 타 도메인 서브도메인 : ❌ ESLint 에러
//
// ⚠️ ESLint flat config last-match-wins: 동일 파일에 복수 블록이 같은 rule 선언 시
//    마지막 블록만 유효. 도메인/서브도메인 블록은 적용 패턴을 명시적으로 포함해야 합니다.
// ─────────────────────────────────────────────────────────────────────────────

// ── 공통 패턴 상수 ────────────────────────────────────────────────────────────

/**
 * Sub-feature 격리 패턴 — 형제 sub-folder 상대경로 import 금지
 * root file(../types, ../queryKeys 등 단일 세그먼트)은 implicit shared で허용.
 *
 * group: ['../!(_mock)/**'] 는 ESLint 내부의 ignore 패키지가 '..' 경로와
 * extglob(!(...))을 지원하지 않아 런타임에 무효화된다.
 * → regex 옵션으로 대체: '../<folder>/<file>' 형태를 차단하되 '../_mock/' 제외.
 *
 * 이 상수를 각 서브도메인 블록의 patterns에 spread하여
 * flat config last-match-wins 버그도 함께 해소한다.
 */
const SUB_FEATURE_ISOLATION_PATTERN = {
  // '../sibling-folder/...' 만 금지 (형제 sub-feature 직접 접근).
  // '../_mock/' 제외. '../../...' (2+ depth 상위 이동) 는 허용 (도메인 루트·implicit shared, ARCHITECTURE §2.B).
  // sibling 폴더명은 점(.)으로 시작하지 않음으로 '../../foo' 오탐 방지.
  regex: '^\\.\\.\\/(?!_mock\\/|_shared\\/|\\.)([^/]+)\\/',
  message: '[Sub-feature] 형제 sub-folder 직접 import 금지. 진짜 공유 구현이면 _shared/<cluster>/ 로, 계약이면 부모 root 로 승격하세요.',
}

/**
 * _shared/<cluster> 역방향 금지 — _shared 는 sub-feature 를 import 할 수 없다.
 * (_shared → sub-feature 의존이 생기면 그 코드는 _shared 가 아니라 해당 sub-feature 소유 — ARCHITECTURE §2.B)
 */
const SHARED_CLUSTER_REVERSE_BAN = {
  group: [
    '@/features/event/schedule/option-schedule/**',
    '@/features/event/schedule/participant/**',
    '@/features/event/schedule/list/**',
    '@/features/event/schedule/form/**',
    '@/features/event/schedule/notice/**',
    '@/features/event/schedule/share/**',
  ],
  message: '[_shared] _shared 클러스터는 sub-feature 를 import 할 수 없습니다 (역방향 의존 금지 — ARCHITECTURE §2.B).',
}

const PRIMITIVES_BAN = {
  group: ['@/shared/primitives/**'],
  message: '[FSD] features/entities/widgets는 @/shared/primitives를 직접 import할 수 없습니다. @/shared/ui 또는 @/shared/components를 사용하세요.',
}

const FEATURES_BARREL_BANS = [
  {
    group: [
      '@/features/*/index', '@/features/*/index.ts',
      '@/features/*/*/index', '@/features/*/*/index.ts',
      '@/features/*/*/*/index', '@/features/*/*/*/index.ts',
    ],
    message: '[FSD] features barrel import 금지. 직접 파일 경로로 import하세요. (예: @/features/auth/useLogin)',
  },
  {
    group: [
      '@/entities/*/index', '@/entities/*/index.ts',
      '@/entities/*/*/index', '@/entities/*/*/index.ts',
    ],
    message: '[FSD] entities barrel import 금지. 직접 파일 경로로 import하세요.',
  },
]

/**
 * shared / widgets — 배럴(`import from '@/shared/lib'` 등)만 금지.
 * pattern `group`의 `@/shared/lib`는 `@/shared/lib/foo`에까지 매칭되어 전역 오탐이 나므로 paths(정확 일치)만 사용한다.
 */
const SHARED_BARREL_PATH_MESSAGE =
  '[FSD] shared/widgets 배럴 import 금지. @/shared/ui/button, @/widgets/layout/AdminLayout 처럼 실제 모듈 경로를 사용하세요.'

const SHARED_LAYER_BARREL_PATHS = [
  '@/shared/ui',
  '@/shared/ui/index',
  '@/shared/ui/index.ts',
  '@/shared/components',
  '@/shared/components/index',
  '@/shared/components/index.ts',
  '@/shared/hooks',
  '@/shared/hooks/index',
  '@/shared/hooks/index.ts',
  '@/shared/lib',
  '@/shared/lib/index',
  '@/shared/lib/index.ts',
  '@/shared/lib/validation',
  '@/shared/lib/validation/index',
  '@/shared/lib/validation/index.ts',
  '@/widgets/layout',
  '@/widgets/layout/index',
  '@/widgets/layout/index.ts',
  '@/widgets/guards',
  '@/widgets/guards/index',
  '@/widgets/guards/index.ts',
].map((name) => ({ name, message: SHARED_BARREL_PATH_MESSAGE }))

const sharedBarrelPathsRestriction = { paths: SHARED_LAYER_BARREL_PATHS }

const FEATURE_PATTERN_BANS = FEATURES_BARREL_BANS

// ── 크로스 도메인 entities store 금지 ───────────────────────────────────────
// FSD: features → entities 같은 도메인 store 읽기(selector)는 허용.
// 크로스 도메인 store import 만 ESLint 로 차단 (mutation + read 모두 위험).
// no-restricted-imports 는 import path 단위이므로 mutation/read 구분은 불가
// → 크로스 도메인 store 경로 자체를 금지하여 의존 방향을 보호한다.
//
// ⚠️ entities/auth/store 의 크로스 도메인 read (useAuthStore selector)는
//    현재 event/company 파일에서 7곳 사용 중 → 점진 이관 대상 (usePermissions 훅 등으로).
//    ESLint warn 으로 감지만 하고, 즉시 block 하지 않는다.

const EVENT_CROSS_DOMAIN_STORE_BAN = {
  group: ['@/entities/masking/store'],
  message: '[FSD] features/event는 크로스 도메인 entities store를 import할 수 없습니다. 같은 도메인(entities/event) 또는 app 레이어에서만 접근하세요.',
}

const COMPANY_CROSS_DOMAIN_STORE_BAN = {
  group: ['@/entities/event/store', '@/entities/masking/store'],
  message: '[FSD] features/company는 크로스 도메인 entities store를 import할 수 없습니다. app 레이어에서만 접근하세요.',
}

// ── 크로스 도메인 금지: 서브도메인 간만 적용 (도메인 루트 파일은 허용) ────────

/**
 * features/event 도메인 파일이 금지해야 할 company 서브도메인 경로
 * features/company/ 루트 파일은 허용 (공개 API)
 */
const EVENT_COMPANY_SUBDOMAIN_BAN = {
  group: [
    '@/features/company/group/**',
    '@/features/company/orgnz/**',
    '@/features/company/hrCode/**',
    '@/features/company/company-list/**',
  ],
  message: '[Architecture] features/event는 features/company 서브도메인을 import할 수 없습니다. 공통 코드는 features/company/ 루트로 승격하세요.',
}

/**
 * features/company 도메인 파일이 금지해야 할 event 서브도메인 경로
 * features/event/ 루트 파일(SelectEvent, EventSearchForm 등)은 허용 (공개 API)
 */
const COMPANY_EVENT_SUBDOMAIN_BAN = {
  group: [
    '@/features/event/schedule/**',
    '@/features/event/member/**',
    '@/features/event/room/**',
    '@/features/event/transport/**',
    '@/features/event/event-list/**',
  ],
  message: '[Architecture] features/company는 features/event 서브도메인을 import할 수 없습니다. 공통 코드는 features/event/ 루트로 승격하세요.',
}

// 도메인 블록에서 사용하는 기본 패턴 묶음
const EVENT_BASE = [PRIMITIVES_BAN, ...FEATURE_PATTERN_BANS, EVENT_CROSS_DOMAIN_STORE_BAN, EVENT_COMPANY_SUBDOMAIN_BAN]
const COMPANY_BASE = [PRIMITIVES_BAN, ...FEATURE_PATTERN_BANS, COMPANY_CROSS_DOMAIN_STORE_BAN, COMPANY_EVENT_SUBDOMAIN_BAN]

// ── Sub-feature 절대경로 형제 격리 ───────────────────────────────────────────
// SUB_FEATURE_ISOLATION_PATTERN(상대경로 regex)은 '@/features/<domain>/<sibling>/**'
// 절대경로 import 를 잡지 못한다 → sub-feature 폴더 단위 블록으로 보완한다.

const SUB_FEATURES_BY_DOMAIN = {
  'auth': ['find', 'login', 'logout', 'result', 'signup', 'terms-reagree'],
  'event/schedule': ['form', 'list', 'notice', 'option-schedule', 'participant', 'share'],
  'event/member': ['bulk', 'invite', 'unsigned', 'list', 'search', 'uniform'],
  'event/event-list': ['form', 'list'],
  'event/room': ['auto-assign', 'cancel-assign', 'confirm-assign', 'excel-register', 'info-load', 'manual-assign', 're-register', 'ui'],
  'event/transport': ['assignment', 'form', 'list'],
  'company/group': ['delegation', 'invite', 'list'],
  'company/orgnz': ['excel', 'member-move', 'name-edit'],
}

/**
 * sub-feature 폴더별 블록 생성 — 형제 sub-feature 절대경로 import 금지.
 * last-match-wins: basePatterns 에 해당 도메인 블록의 패턴 전체(SUB_FEATURE_ISOLATION_PATTERN 제외)를
 * 그대로 전달해야 도메인 제약이 유지된다.
 */
const subFeatureAbsoluteIsolationBlocks = (domainPath, basePatterns) =>
  SUB_FEATURES_BY_DOMAIN[domainPath].map((sub) => ({
    files: [`src/features/${domainPath}/${sub}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...basePatterns,
          {
            group: SUB_FEATURES_BY_DOMAIN[domainPath]
              .filter((s) => s !== sub)
              .map((s) => `@/features/${domainPath}/${s}/**`),
            message: `[Sub-feature] features/${domainPath}/${sub} 는 형제 sub-feature 를 import 할 수 없습니다(절대경로 포함). 진짜 공유 구현이면 _shared/<cluster>/ 로, 계약이면 도메인 root 로 승격하세요. (ARCHITECTURE §2.B 룰 3)`,
          },
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  }))

// 각 서브도메인 블록의 "형제 서브도메인 금지" — 도메인 블록과 sub-feature 생성 블록이 공유
const SCHEDULE_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/event/member/**', '@/features/event/room/**', '@/features/event/transport/**', '@/features/event/event-list/**'],
  message: '[Architecture] features/event/schedule은 형제 서브도메인을 직접 import할 수 없습니다.',
}
const MEMBER_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/event/schedule/**', '@/features/event/room/**', '@/features/event/transport/**', '@/features/event/event-list/**'],
  message: '[Architecture] features/event/member는 형제 서브도메인을 직접 import할 수 없습니다.',
}
const EVENT_LIST_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/event/schedule/**', '@/features/event/member/**', '@/features/event/room/**', '@/features/event/transport/**'],
  message: '[Architecture] features/event/event-list는 형제 서브도메인을 직접 import할 수 없습니다.',
}
const ROOM_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/event/schedule/**', '@/features/event/member/**', '@/features/event/transport/**', '@/features/event/event-list/**'],
  message: '[Architecture] features/event/room은 형제 서브도메인을 직접 import할 수 없습니다.',
}
const TRANSPORT_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/event/schedule/**', '@/features/event/member/**', '@/features/event/room/**', '@/features/event/event-list/**'],
  message: '[Architecture] features/event/transport는 features/event 서브도메인을 import할 수 없습니다. features/event/ 루트(EventSearchForm, SelectEvent 등)만 사용하세요.',
}
const GROUP_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/company/orgnz/**', '@/features/company/hrCode/**', '@/features/company/company-list/**'],
  message: '[Architecture] features/company/group은 형제 서브도메인을 직접 import할 수 없습니다.',
}
const ORGNZ_SIBLING_SUBDOMAIN_BAN = {
  group: ['@/features/company/group/**', '@/features/company/hrCode/**', '@/features/company/company-list/**'],
  message: '[Architecture] features/company/orgnz는 형제 서브도메인을 직접 import할 수 없습니다.',
}

// ─────────────────────────────────────────────────────────────────────────────

export default defineConfig([
  globalIgnores(['dist']),

  // 1. TypeScript 기본 규칙
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.recommended,
      reactRefresh.configs.vite,
    ],
    plugins: {
      'react-hooks': reactHooks,
      'simple-import-sort': simpleImportSort,
    },
    languageOptions: {
      ecmaVersion: 'latest',
      globals: globals.browser,
    },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      // any 타입 금지 — 타입 안전성 보장
      '@typescript-eslint/no-explicit-any': 'error',
      // type import 강제 — 런타임 import와 타입 import 구분 (번들 최적화 + verbatimModuleSyntax 준수)
      '@typescript-eslint/consistent-type-imports': [
        'error',
        { prefer: 'type-imports', disallowTypeAnnotations: false },
      ],
      'simple-import-sort/imports': 'error',
      'simple-import-sort/exports': 'error',
      // 화살표 함수 전용 (CLAUDE §코드 컨벤션) — 함수 선언문 금지 (named function expression 은 허용)
      'func-style': ['error', 'expression'],
      // console.log·debug 금지 (CLAUDE) — 인프라 로깅은 warn/error/info 만
      'no-console': ['error', { allow: ['warn', 'error', 'info'] }],
    },
  },

  // 2. TanStack Router: Route + Component 혼합 export 허용
  {
    files: ['src/routes/**/*.{ts,tsx}'],
    rules: {
      'react-refresh/only-export-components': 'off',
    },
  },

  // 3. primitives 직접 import 금지 (features/entities/widgets 전역 안전망)
  // ⚠️ 도메인 블록(8, 9번)이 이 블록을 덮어씌우므로 도메인 블록은 PRIMITIVES_BAN·FEATURE_PATTERN_BANS·sharedBarrelPathsRestriction를 포함해야 합니다.
  {
    files: ['src/features/**/*.{ts,tsx}', 'src/entities/**/*.{ts,tsx}', 'src/widgets/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: [PRIMITIVES_BAN, ...FEATURE_PATTERN_BANS], ...sharedBarrelPathsRestriction },
      ],
    },
  },

  // 4. features/entities 배럴 import 금지 (src 전체 안전망) + shared 배럴 paths
  // ⚠️ 도메인 블록이 이 블록을 덮어씌우므로 도메인 블록은 FEATURE_PATTERN_BANS + sharedBarrelPathsRestriction를 포함해야 합니다.
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        { patterns: FEATURE_PATTERN_BANS, ...sharedBarrelPathsRestriction },
      ],
    },
  },

  // 5. shared → app/entities/features/widgets 상향 import 금지 (shared는 최하위 레이어)
  {
    files: ['src/shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...FEATURE_PATTERN_BANS,
            {
              group: ['@/app/**', '@/entities/**', '@/features/**', '@/widgets/**'],
              message: '[FSD] shared 레이어는 app/entities/features/widgets를 import할 수 없습니다. 라우터 등 app 자원은 prop으로 주입하세요.',
            },
          ],
          ...sharedBarrelPathsRestriction,
        },
      ],
    },
  },

  // DataGrid: entities 참조 허용, features/widgets 금지 (블록5 override)
  {
    files: ['src/shared/components/data-grid.tsx'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            PRIMITIVES_BAN,
            ...FEATURE_PATTERN_BANS,
            { group: ['@/features/**', '@/widgets/**'], message: '[FSD] shared 레이어는 features/widgets를 import할 수 없습니다.' },
          ],
          ...sharedBarrelPathsRestriction,
        },
      ],
    },
  },

  // 6. entities → features/widgets 상향 import 금지 (전역 안전망)
  // ⚠️ 아래 entities 수평 import 블록(7번)이 이 블록을 덮어씌움.
  {
    files: ['src/entities/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            ...FEATURE_PATTERN_BANS,
            {
              group: ['@/features/**', '@/widgets/**'],
              message: '[FSD] entities 레이어는 features/widgets를 import할 수 없습니다.',
            },
          ],
          ...sharedBarrelPathsRestriction,
        },
      ],
    },
  },

  // 7. entities 수평 import 금지 (entities/A → entities/B)
  // 각 블록은 블록6을 덮어씌우므로 features/widgets ban과 barrel ban을 함께 포함합니다.
  ...RESTRICTED_ENTITY_DOMAINS.map((domain) => ({
    files: [`src/entities/${domain}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          { group: ['@/features/**', '@/widgets/**'], message: '[FSD] entities 레이어는 features/widgets를 import할 수 없습니다.' },
          ...FEATURE_PATTERN_BANS,
          {
            group: ENTITY_DOMAINS.filter((d) => d !== domain).map((d) => `@/entities/${d}/**`),
            message: `[FSD] entities/${domain}는 다른 entities 도메인을 import할 수 없습니다.`,
          },
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  })),

  // ─────────────────────────────────────────────────────────────────────────
  // 8. features/event 도메인 전체
  //    루트 파일(SelectEvent, EventSearchForm 등): 이 블록이 최종 적용
  //    서브도메인 파일: 아래 10–12번 블록이 이 블록을 덮어씌움
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/features/event/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: EVENT_BASE, ...sharedBarrelPathsRestriction }],
    },
  },

  // 9. features/company 도메인 전체
  {
    files: ['src/features/company/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', { patterns: COMPANY_BASE, ...sharedBarrelPathsRestriction }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 10–12. features/event 서브도메인 — EVENT_BASE + 형제 서브도메인 간 import 금지
  // ─────────────────────────────────────────────────────────────────────────

  {
    files: ['src/features/event/schedule/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...EVENT_BASE,
          SCHEDULE_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // schedule/_shared — 역방향(_shared → sub-feature) 금지. schedule 블록 뒤에
  // 위치해 last-match-wins 로 _shared 파일에 이 제약이 적용된다.
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/features/event/schedule/_shared/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          EVENT_COMPANY_SUBDOMAIN_BAN,
          SHARED_CLUSTER_REVERSE_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  {
    files: ['src/features/event/member/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...EVENT_BASE,
          MEMBER_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  {
    files: ['src/features/event/event-list/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...EVENT_BASE,
          EVENT_LIST_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // 13–16. features/company 서브도메인 — COMPANY_BASE + 형제 서브도메인 간 import 금지
  //
  // COMPANY_EVENT_SUBDOMAIN_BAN은 event 서브도메인만 금지합니다.
  // features/event/ 루트 파일(SelectEvent, EventSearchForm 등)은 허용됩니다.
  // ─────────────────────────────────────────────────────────────────────────

  {
    files: ['src/features/company/group/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...COMPANY_BASE,
          GROUP_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  {
    files: ['src/features/company/orgnz/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...COMPANY_BASE,
          ORGNZ_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  {
    files: ['src/features/company/hrCode/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...COMPANY_BASE,
          {
            group: ['@/features/company/group/**', '@/features/company/orgnz/**', '@/features/company/company-list/**'],
            message: '[Architecture] features/company/hrCode는 형제 서브도메인을 직접 import할 수 없습니다.',
          },
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  {
    files: ['src/features/company/company-list/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...COMPANY_BASE,
          {
            group: ['@/features/company/group/**', '@/features/company/orgnz/**', '@/features/company/hrCode/**'],
            message: '[Architecture] features/company/company-list는 형제 서브도메인을 직접 import할 수 없습니다.',
          },
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // features/event/room — 형제 서브도메인 import 금지
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/features/event/room/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          ...EVENT_BASE,
          ROOM_SIBLING_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // features/event/transport — 형제 서브도메인 import 금지
  // event/company 도메인 루트 파일(SelectEvent, EventSearchForm 등)은 허용
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/features/event/transport/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          PRIMITIVES_BAN,
          ...FEATURE_PATTERN_BANS,
          EVENT_CROSS_DOMAIN_STORE_BAN,
          TRANSPORT_SIBLING_SUBDOMAIN_BAN,
          EVENT_COMPANY_SUBDOMAIN_BAN,
          SUB_FEATURE_ISOLATION_PATTERN,
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // features/process — 도메인 횡단 프로세스 tier (ARCHITECTURE §2.B Cross-domain).
  // process → 도메인 features 역방향 import 금지. 모든 도메인 → process 허용.
  // ─────────────────────────────────────────────────────────────────────────
  {
    files: ['src/features/process/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': ['error', {
        patterns: [
          PRIMITIVES_BAN,
          ...FEATURE_PATTERN_BANS,
          {
            group: ['@/features/event/**', '@/features/company/**', '@/features/auth/**', '@/features/account/**', '@/features/mypage/**', '@/features/client/**', '@/features/notification/**', '@/features/sms/**', '@/features/masking/**'],
            message: '[process] features/process 는 도메인 features 를 import 할 수 없습니다 (역방향 의존 금지 — entities·shared 만, 도메인 타입은 주입).',
          },
        ],
        ...sharedBarrelPathsRestriction,
      }],
    },
  },

  // ─────────────────────────────────────────────────────────────────────────
  // Sub-feature 절대경로 형제 격리 — 도메인×sub-feature 폴더별 생성 블록.
  // 각 도메인 블록 뒤(last-match-wins)에서 해당 도메인 패턴 + 형제 절대경로 ban 적용.
  // ─────────────────────────────────────────────────────────────────────────
  ...subFeatureAbsoluteIsolationBlocks('auth', [PRIMITIVES_BAN, ...FEATURE_PATTERN_BANS]),
  ...subFeatureAbsoluteIsolationBlocks('event/schedule', [...EVENT_BASE, SCHEDULE_SIBLING_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('event/member', [...EVENT_BASE, MEMBER_SIBLING_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('event/event-list', [...EVENT_BASE, EVENT_LIST_SIBLING_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('event/room', [...EVENT_BASE, ROOM_SIBLING_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('event/transport', [PRIMITIVES_BAN, ...FEATURE_PATTERN_BANS, EVENT_CROSS_DOMAIN_STORE_BAN, TRANSPORT_SIBLING_SUBDOMAIN_BAN, EVENT_COMPANY_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('company/group', [...COMPANY_BASE, GROUP_SIBLING_SUBDOMAIN_BAN]),
  ...subFeatureAbsoluteIsolationBlocks('company/orgnz', [...COMPANY_BASE, ORGNZ_SIBLING_SUBDOMAIN_BAN]),

  // 테스트 파일 예외 — cross-sub-feature mock 허용
  {
    files: ['**/*.test.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: { 'no-restricted-imports': 'off' },
  },

  // E2E(Playwright) 스펙 예외 — 테스트 진행 로그 console.log 허용 (앱 코드 아님)
  {
    files: ['e2e/**/*.ts'],
    rules: { 'no-console': 'off' },
  },
])
