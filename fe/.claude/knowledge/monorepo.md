# 모노레포·빌드 환경

> 진실: `fe/pnpm-workspace.yaml`, `fe/package.json`, 각 패키지 `package.json`, `appUser/metro.config.js`.

## Workspace

- 패키지: `webAdmin`, `appUser`, `packages/*` → `@repo/design-token`, `@repo/api`, `@repo/common-code`, `@repo/icons`
- 엔진: `fe/package.json`의 `engines` (Node **`22.21.1` 고정**, pnpm `>=10.0.0 <11.0.0`) · `.nvmrc`·CI와 동일, 로컬은 nvm-windows·공식 MSI 등

## pnpm hoisting (`fe/.npmrc`)

- `public-hoist-pattern[]`으로 Expo/RN 에코시스템(`*babel*`, `@expo/*`, `expo-*`, `react-native*` 등)만 선택적 hoist
- 이유: Xcode `react-native-xcode.sh` → Metro가 일반 Node module resolution을 사용하므로 phantom dependency resolve 실패
- `node-linker=hoisted`(Expo 공식) 적용 — `auto-install-peers=true`·`engine-strict=true`와 함께 `.npmrc`에 설정. RN/Xcode·Metro 의 phantom dependency resolve 를 위해 `public-hoist-pattern[]`(`@react-native/*`·`@react-native-community/*` 포함)도 병행

## pnpm 의존성 보안 (`fe/package.json` → `pnpm`)

정본: `fe/package.json`의 `pnpm.patchedDependencies` · `pnpm.overrides`. 진단: `fe/` 루트 `pnpm audit`.

### patchedDependencies

| 패키지 | 파일 | 목적 |
|--------|------|------|
| `@expo/cli@55.0.24` | `fe/patches/@expo__cli@55.0.24.patch` | Node 22 + Windows 비-ASCII 경로에서 `fs.cpSync` segfault 우회 (한글 사용자명 등) |

### overrides (transitive 보안 — upstream 미반영 시)

**성격**: Expo·Metro·Jest 등 **상위 패키지가 아직 패치 버전을 끌어오지 않을 때** lockfile 단계에서 transitive 버전을 올리는 **임시 안전망**. 근본 해결은 upstream(Expo SDK·`metro-config`·`xcode` 등) 업그레이드. Expo SDK 메이저 업 시 override 필요 여부를 `pnpm audit`로 재확인.

| 패키지 | override | 취약점(요약) | 주요 경로 | FE 소스 직접 사용 |
|--------|----------|--------------|-----------|-------------------|
| `yaml` | `>=2.8.3` | 깊은 YAML 중첩 시 stack overflow | `expo` → `metro-config` | 없음 |
| `postcss` | `>=8.5.10` | CSS stringify XSS (`</style>`) | `expo` → `@expo/metro-config`; webAdmin Tailwind devDep | webAdmin **직접** devDep `postcss@8.5.15` (`webAdmin/package.json`) |
| `ws@>=8.0.0 <8.20.1` | `>=8.20.1` | 미초기화 메모리 노출 | `@expo/cli`; `jest-environment-jsdom` → `jsdom` | **없음** (개발·테스트 도구만) |

> `ws` 7.x(Metro·RN dev middleware)는 advisory 취약 범위(`>=8.0.0 <8.20.1`) 밖이므로 override 대상 아님.

### 미해결 (override 보류)

| 패키지 | 이유 |
|--------|------|
| `uuid@7.0.3` | `expo` → `@expo/config-plugins` → `xcode@3.0.1` 고정. 패치는 `>=11.1.1`(major). iOS 빌드 설정 파싱 호환 리스크 — **Expo/`xcode` upstream 대기** |

### 운영 절차

1. `pnpm audit` (루트)
2. 직접 의존성이면 해당 `package.json` 버전 bump
3. transitive만 해당하면 `pnpm.overrides`에 **patch/minor**만 추가·갱신 (major는 upstream·회귀 테스트 후)
4. `pnpm install` → `pnpm audit` 재실행 → Expo Metro·webAdmin Jest smoke
5. Expo SDK 업그레이드 PR마다 overrides·patchedDependencies **재검토** (제거 가능 여부)

## 모듈 해석

- **webAdmin (Vite)**: `@repo/api`·`@repo/common-code`·`@repo/icons`는 `optimizeDeps.exclude`에 넣어 workspace 패키지를 pre-bundle하지 않음(`webAdmin/vite.config.ts`). `@tanstack/react-query-devtools`도 동일. `@repo/design-token`은 `resolve.alias`로 `packages/design-token/src` 직접 참조. 서브패스 해석은 각 패키지 `package.json` `exports`가 정본.
- **appUser (Metro)**: `tsconfig.json` `paths` + `babel.config.js` alias. `@repo/api` 루트는 정규식으로 정확 매칭, 서브패스는 `^@repo/api/(.+)` → `modules/$1`
- **신규 API 모듈**: `packages/api/package.json` `exports` 한 줄만 추가 (appUser tsconfig는 와일드카드로 충분)

## Metro (appUser)

- **`EXPO_NO_METRO_WORKSPACE_ROOT=1`**: `appUser/eas.json` 프로파일 `env`(예: `base`)에 설정 — Metro가 모노레포 루트를 workspace로 잡는 문제 방지. 로컬 `pnpm dev:app` / `appUser`의 `start` 스크립트에는 **포함되어 있지 않음**(`appUser/README.md`·`docs/SETUP-GUIDE.md`와 동일).
- `watchFolders`에 상위 `node_modules` 포함, 무관 패키지는 `blockList`로 제외 (`metro.config.js`)
- workspace 패키지 아래 중복 `node_modules`로 인한 이중 React 로드 방지 패턴은 `metro.config.js` 주석·`blockList` 참고

## design-token 빌드

- `prepare`/`build`: `tsup` → `preset.native.cjs` 등 dist. appUser는 dist 소비; webAdmin은 주로 `preset.js` src

## 루트 스크립트 (`fe/package.json`)

- 개발: `dev:admin`, `dev:app`, `dev:app:clear`
- 빌드·배포: `build:common`, `build:admin:dev|prod`, `build:app:prod`, `preview:admin` (appUser dev/preview·OTA·디바이스 등록은 루트 별칭 제거 → `pnpm -F appUser build:dev|build:dev:device|build:preview|update|device:create`)
- 품질: `lint`, `lint:fix`, `type-check` (전체 워크스페이스 병렬 — webAdmin `tsc -b`는 앱·설정·Jest만), `type-check:admin:e2e` (webAdmin E2E 스펙 TS만), `check` (lint + type-check + test 통합)
- 테스트: `test`, `test:admin`, `test:app`, `e2e`. webAdmin coverage 진단(옵셔널): `pnpm -F webAdmin test:coverage` — `jest --runInBand --coverage`. `jest.config.cjs` threshold 70% 는 현재 미달이라 CI 강제 X
- 유틸: `openapi` → `scripts/output/api-openapi-verify.{md,json}`, `generate:icons`, `clean` (일부 `node_modules`·`packages/design-token/dist` 등 — 스크립트 본문 참고)
- git hook: `prepare: lefthook install` — `pnpm install` 시 자동. 정본 [`fe/lefthook.yml`](../../lefthook.yml) (pre-commit: staged 파일 — webAdmin/appUser `prettier --write` + `eslint --fix`, packages `eslint --fix`; pre-push: `pnpm type-check`)

## 자주 쓰는 경로

- 토큰: `packages/design-token/src/tokens/`
- API: `packages/api/src/modules/`
- 아이콘 패키지: `packages/icons/src/`
