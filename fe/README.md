# Moggoji 프론트엔드 모노레포

> **pnpm workspace** — `webAdmin` · `appUser` · `@repo/design-token` · `@repo/api` · `@repo/common-code` · `@repo/icons` (`pnpm-workspace.yaml`: `packages/*`, `webAdmin`, `appUser`)
>
> 앱별 README: [webAdmin/README.md](./webAdmin/README.md) · [appUser/README.md](./appUser/README.md)

Moggoji는 기업 행사를 종단 간 운영하는 플랫폼입니다. 관리자는 **webAdmin**에서 행사·조직·구성원을 관리하고, 참가자는 **appUser**(moggoji) 앱으로 초대를 수락합니다.

---

## 디렉터리 구조

```
fe/
├── webAdmin/               # 관리자 웹 (React 19 + Vite + TanStack Router)
├── appUser/                # 참가자 앱 — 상세는 appUser/README.md
├── packages/
│   ├── design-token/       # @repo/design-token — 디자인 토큰 · Tailwind preset
│   ├── api/                # @repo/api — HTTP 클라이언트 · 타입 · 에러 코드
│   ├── common-code/        # @repo/common-code — 공통코드 store · hooks (Zustand)
│   └── icons/              # @repo/icons — SVG 아이콘 (공통코드 매핑 포함)
├── .claude/                # Claude Code 설정 · knowledge
├── lefthook.yml            # git pre-commit / pre-push 훅
├── pnpm-workspace.yaml
└── package.json            # 루트 스크립트
```

**서버 명세(SSOT)·이벤트 카탈로그**: **`fe/`의 부모 디렉터리 `ef`와 같은 층**에 **`server-docs/`** 가 있다(API HTML `docs-api/`, SSE·인증 등 `docs-spec/`·`docs-api/event-catalog/` 등). **`fe/` 기준 경로**: `../server-docs/`. 코드·가이드에 나오는 `server-docs/...` 는 통상 **`ef/server-docs`** 를 가리킨다(OpenAPI 라이브 스펙과 병행).

---

## 빠른 시작

**사전 요구사항**: Node.js **`22.21.1` 고정** (`fe/package.json` `engines`·`fe/.nvmrc`·CI). pnpm `>=10.0.0 <11.0.0`.

```bash
# fe/ 루트에서 — workspace 전체 의존성 설치
pnpm install

# webAdmin 개발 서버 (localhost:8001)
pnpm dev:admin
```

appUser 개발·빌드 명령은 [appUser/README.md](./appUser/README.md) 참고.

---

## Claude Code CLI (`claude`)

터미널에서 [Claude Code](https://docs.anthropic.com/en/docs/claude-code)를 쓰는 경우, **프로젝트와 무관하게** 로컬 Node/npm PATH가 맞아야 한다.

1. Node **22.21.1** 단일화: `where.exe node`(Windows)로 실제 실행 경로를 확인하고, **PATH에 다른 Node 여러 개가 있으면** 의도한 22.21.1 하나만 오도록 정리한 뒤 터미널·Cursor 재시작.
2. 전역 설치: `npm install -g @anthropic-ai/claude-code`
3. 확인: `where.exe claude`, `claude --version` — 인식이 안 되면 `npm prefix -g` 출력 경로(예: `%AppData%\npm`)가 사용자 PATH에 있는지 확인.

---

## 프로젝트 구성

### webAdmin — 관리자 웹

| 항목 | 내용 |
|------|------|
| 경로·패키지명 | `fe/webAdmin/` · pnpm 패키지 **`webAdmin`** |
| 스택 | React **19.2.5** + TypeScript **5.9.3** + Vite **6.4.2** |
| 라우팅 | TanStack Router (파일 기반) |
| 상태 관리 | TanStack Query v5 + Zustand v5 |
| 스타일 | Tailwind CSS + shadcn/ui (Radix UI 기반) |
| 아키텍처 | Feature-Sliced Design (FSD) |
| 테스트 | Jest **30.3.0** + React Testing Library + Playwright **1.58.2** (`@playwright/test` — `webAdmin/package.json`) |

상세 문서: [webAdmin/docs/](./webAdmin/docs/README.md)

---

### @repo/design-token — 디자인 토큰 패키지

`packages/design-token/src/tokens/`에 **colors · typography · radius · shadow · zIndex**를 둔다. **spacing**은 별도 토큰 파일 없이 Tailwind 기본 spacing 스케일을 그대로 쓴다(프리셋에서 spacing 테마를 덮어쓰지 않음).

| 파일 | 대상 | 특징 |
|------|------|------|
| `preset.js` | webAdmin (Web) | `src/tailwind/preset.js` — Vite ESM 직접 참조. typography 등 px→rem 변환. **spacing 오버라이드 없음** |
| `preset.native.cjs` | appUser (RN) | `dist/tailwind/preset.native.cjs` — Metro `require()`용 CJS 산출물 (`tsup` 빌드) |

> **토큰·native preset(dist) 변경 시**: `pnpm build:common` (`@repo/design-token`의 `tsup`). webAdmin `preset.js`는 src 직접 참조로 HMR 즉시 반영.

상세 문서: [packages/design-token/README.md](./packages/design-token/README.md)

---

### @repo/api — API 패키지

HTTP 클라이언트, 토큰 갱신(isRefreshing + failedQueue), API 타입·에러 코드를 제공합니다. 모든 API 함수는 4종 헬퍼(`apiPost`, `apiPostSys`, `apiPostBlob`, `apiPostFormData`)로 작성됩니다.

| 항목 | 내용 |
|------|------|
| 경로 | `fe/packages/api/` |
| export 키 | **32개** (`package.json` `exports`) — 루트 `.` · `./types` · **도메인 모듈 30개** `./<name>` |
| webAdmin | `package.json` `exports` field |
| appUser | `tsconfig.json` paths (`@repo/api/*` → `modules/*`) |

> 새 API 모듈을 추가할 때는 `package.json exports` 1곳만 수정합니다. appUser tsconfig의 와일드카드 경로(`@repo/api/*`)가 자동으로 커버합니다.

상세 문서: [packages/api/README.md](./packages/api/README.md) — 서버 명세와의 정합은 팀 `api-docs`·Gateway OpenAPI(`v3/api-docs`)와 `packages/api/src/modules/`를 대조한다(자동: `pnpm openapi` 한 방 — fetch+검사 리포트+타입 재생성).

> **타입은 OpenAPI 생성물에서 파생** (codegen): `pnpm openapi` 가 검사와 함께 `packages/api/src/generated/openapi.ts` (커밋됨) 를 생성하고, 모듈 요청 타입은 `Pick<components['schemas'][...]>` + 리터럴 보강, 응답/DTO 는 FE 모양 유지 + 키 정합 가드로 서버 드리프트를 컴파일 타임에 차단한다. 가이드: [packages/api/README.md §OpenAPI codegen](./packages/api/README.md).

---

### @repo/common-code — 공통코드 store·hooks 패키지

서버 `/commonCode/getCommonCodeGroupedList` 응답을 Zustand store에 적재하고, `useCodeList` 훅으로 공급합니다. webAdmin·appUser 양쪽이 동일한 패키지를 공유합니다.

| 항목 | 내용 |
|------|------|
| 경로 | `fe/packages/common-code/` |
| exports | `.` · `./store` · `./actions` · `./useCodeList` |
| 빌드 | 없음 (source-only) |
| peerDeps | react · zustand |

상세 문서: [packages/common-code/README.md](./packages/common-code/README.md)

---

### @repo/icons — 공유 SVG 아이콘 패키지

서버 공통코드(`codeType/codeId`)에 대응하는 SVG 아이콘과 범용 아이콘을 관리합니다. 폴더 컨벤션 기반으로 `index.ts`(named export)와 `map.ts`(동적 lookup)를 자동 생성합니다.

| 항목 | 내용 |
|------|------|
| 경로 | `fe/packages/icons/` |
| exports | `.` · `./map` · `./types` |
| 빌드 | 없음 (SVG 변경 시 `pnpm generate:icons` · `prepare` 자동 생성) |
| 컨벤션 | `src/{CODETYPE}/{CODEID}.svg` (공통코드), `src/common/{name}.svg` (범용) |

```typescript
// named import (tree-shaking)
import { TransportTypeBus } from '@repo/icons'

// 동적 lookup (공통코드 codeType + codeId)
import { getCodeIcon } from '@repo/icons/map'
const Icon = getCodeIcon('TRANSPORT_TYPE', 'BUS')
```

> SVG 추가/삭제 후 반드시 `pnpm generate:icons` 실행.

---

## 루트 스크립트

`fe/package.json` 기준.

| 명령어 | 설명 |
|--------|------|
| `pnpm dev:admin` | webAdmin 개발 서버 (`localhost:8001`) |
| `pnpm dev:app` | appUser Metro (`appUser`의 `start`) |
| `pnpm dev:app:clear` | Metro + 캐시 클리어 (`appUser`의 `start:clear`) |
| `pnpm build:common` | `@repo/design-token` 빌드 (`tsup`, 토큰·Tailwind preset) |
| `pnpm build:admin:dev` | webAdmin 개발 모드 빌드 |
| `pnpm build:admin:prod` | webAdmin 프로덕션 빌드 |
| `pnpm build:app:prod` | appUser EAS `production` 프로파일 (그 외 appUser EAS·OTA·디바이스 명령은 `pnpm -F appUser build:dev` / `build:dev:device` / `build:preview` / `update` / `device:create`) |
| `pnpm preview:admin` | webAdmin `vite preview` |
| `pnpm lint` | 양쪽 ESLint |
| `pnpm lint:fix` | 양쪽 ESLint `--fix` |
| `pnpm generate:icons` | `@repo/icons` 코드 생성 (`src/index.ts` + `src/map.ts`) |
| `pnpm type-check` | `type-check` 스크립트가 있는 워크스페이스 병렬 실행 — **webAdmin**, **appUser**, **packages/api**, **packages/common-code**, **packages/icons** (`pnpm -r --parallel run type-check`). **`@repo/design-token`** 은 해당 스크립트 없음 |
| `pnpm type-check:admin:e2e` | webAdmin E2E 스펙(`e2e/**/*.ts`)만 `tsc -p tsconfig.e2e.json` |
| `pnpm check` | lint + type-check + test 통합 실행 (커밋 전 로컬 검증) |
| `pnpm test` | webAdmin + appUser 테스트 연속 실행 |
| `pnpm test:admin` | webAdmin만 Jest |
| `pnpm test:app` | appUser만 Jest |
| `pnpm test:watch:app` | appUser Jest watch 모드 (파일 변경 시 자동 재실행) |
| `pnpm e2e` | webAdmin Playwright |
| `pnpm openapi` | **한 방**: Gateway 스펙 fresh fetch → `@repo/api` 대조 리포트(`scripts/output/api-openapi-verify.{md,json}`) → 타입 재생성(`generated/openapi.ts`). 이후 `pnpm type-check` 로 영향 확인 |
| `pnpm design-token-diff` | `@repo/design-token` ↔ Figma Variables 레퍼런스(`registry/design-token-figma.json`) equality 대조 (결과: `scripts/output/design-token-verify.{md,json}`, mismatch 시 exit 1) |
| `pnpm design-token-scan` | arbitrary className(`rounded-[...]` 등) 검출 비차단 스캐너 (결과: `scripts/output/design-token-scan.{md,json}`. `--strict` 시 위반 있으면 exit 1) |
| `pnpm clean` | 전체 `node_modules` + design-token `dist` + `scripts/output` 삭제 (환경 초기화 후 `pnpm install`) |

`pnpm install` 시 root `prepare` → `lefthook install` (git hook 동기화).

---

## Git hook · CI 검증

### lefthook (`lefthook.yml`)

| 훅 | 동작 |
|----|------|
| **pre-commit** (parallel) | staged TS/JS — `webAdmin/**`·`appUser/**` 는 Prettier(`--write`)+ESLint(`--fix`), `packages/**` 는 ESLint만(webAdmin 룰). `stage_fixed: true`. (수동 전체 포맷: `pnpm -F webAdmin format` / `pnpm -F appUser format`) |
| **pre-push** | `pnpm type-check` |

설치: `pnpm install` (root `prepare`). 수동: `pnpm exec lefthook install`. 우회 `--no-verify`는 CI에서 동일 검증이 재실행됨.

### GitLab CI (`.gitlab-ci.yml`)

| 잡 | 트리거 | 검증 |
|----|--------|------|
| `verify_admin` | MR (webAdmin/packages 변경) | `webAdmin lint` + `type-check` + `test:run` |
| `verify_app` | MR (appUser/packages 변경) | `appUser type-check` + `lint` + `test:run` |
| `review:ai` | MR | Claude Code 자동 리뷰 |
| `e2e_admin` | **수동 트리거** (when: manual, MR 한정) | webAdmin Playwright E2E (`pnpm e2e`) — 앱 기동 필요·환경 변수 필요로 자동 실행 제외 |
| `build_web_*` / `deploy_web_*` | develop · main (수동 빌드 → 자동 배포) | webAdmin Vite 빌드 → 호스트 배포. **develop/main 파이프라인은 이 build→deploy 만** (verify·e2e 없음) |

Node **22.21.1** · pnpm **10.0.0** (`package.json` `engines` · CI 변수와 일치).

---

## 의존성 보안 (`pnpm audit`)

`fe/` 루트에서 `pnpm audit`으로 transitive 취약점을 확인한다. **CI 강제는 아님** — 로컬·릴리즈 전 점검용.

| 메커니즘 | 위치 | 용도 |
|----------|------|------|
| **`pnpm.overrides`** | `fe/package.json` | upstream(Expo·Metro·Jest 등)이 아직 패치 transitive를 끌어올 때 lockfile 단계 강제 bump (`yaml` · `postcss` · `ws` 8.x) |
| **`pnpm.patchedDependencies`** | `fe/package.json` + `fe/patches/` | `@expo/cli` Windows·Node 22 비-ASCII 경로 `fs.cpSync` 우회 |
| **직접 devDep bump** | `webAdmin/package.json` | `postcss@8.5.15` (Tailwind 파이프라인) |

- **`ws`**: FE 소스에서 import하지 않음 — `@expo/cli`·Jest/jsdom 등 **개발·테스트 도구** transitive만 해당.
- **`uuid@7`**: `expo` → `xcode` 경로 — 패치 버전이 major(`>=11.1.1`)라 override 보류. Expo upstream 대기.
- override는 **임시 안전망**이며, Expo SDK 업그레이드 시 재검토. 상세 표·운영 절차: [`.claude/knowledge/monorepo.md`](./.claude/knowledge/monorepo.md) §pnpm 의존성 보안.

---

## 문서

| 위치 | 설명 |
|------|------|
| [fe/CLAUDE.md](./CLAUDE.md) | 모노레포 공통 강제 규칙 (검증 · `@repo/api` · 용어 통일) |
| [.claude/](./.claude/README.md) | Claude Code — 에이전트 · 스킬 · 훅 · 커맨드 · knowledge |
| [.claude/AUTOMATION.md](./.claude/AUTOMATION.md) | **자동화 개발자 가이드** — 검수·동기화 원리 · SoT 지도 · 도구 실행법 · 디자인토큰 · Figma 연동 (핸드오프용) |
| [webAdmin/docs/](./webAdmin/docs/README.md) | webAdmin 전용 (FSD · 컴포넌트 · 테스트) |
