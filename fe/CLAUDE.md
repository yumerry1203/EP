# fe (Moggoji 프론트 모노레포)

> **pnpm workspace**: `webAdmin` · `appUser` · `@repo/design-token` · `@repo/api` · `@repo/common-code` · `@repo/icons` (`fe/pnpm-workspace.yaml` 기준)
>
> Claude Code 세션의 **최상위 규칙 파일**. `webAdmin/CLAUDE.md`, `appUser/CLAUDE.md` 는 작업 위치(cwd)에 따라 자동으로 함께 로드된다.

## 프로젝트 개요 (자동 로드)

@./README.md

## 검증 (작업 완료 정의)

| 범위 | 명령 (fe/ 루트에서) |
|------|---------------------|
| **양쪽 lint** | `pnpm lint` (또는 자동수정: `pnpm lint:fix`) |
| **양쪽 tsc** | `pnpm type-check` |
| webAdmin 단독 | `pnpm -F webAdmin lint && pnpm -F webAdmin type-check` (`tsc -b` — 앱·설정·Jest. E2E 스펙 TS는 [webAdmin/CLAUDE.md](./webAdmin/CLAUDE.md)대로 `pnpm type-check:admin:e2e` 별도) |
| appUser 단독 | `pnpm -F appUser lint && pnpm -F appUser type-check` |
| 테스트 | `pnpm test` (양쪽 연속) · `pnpm test:admin` · `pnpm test:app` · `pnpm e2e` (Playwright) · (webAdmin E2E 스펙 TS) `pnpm type-check:admin:e2e` |
| 커버리지 (옵셔널) | `pnpm -F webAdmin test:coverage` — webAdmin Jest `--coverage`. `webAdmin/jest.config.cjs` 의 `coverageThreshold` 70% 는 현재 미달 상태이므로 진단용으로만 사용 (CI 강제 X). 임계치 조정은 별도 결정 사항. |
| **통합 검증** | `pnpm check` (lint + type-check + test 한 번에) |
| **OpenAPI 대조** | `pnpm openapi` — fetch+검사+타입 재생성 한 방: `@repo/api` ↔ Gateway `v3/api-docs` 대조 리포트(`scripts/output/api-openapi-verify.{md,json}`) + `generated/openapi.ts` 갱신 |
| **의존성 보안 (옵셔널)** | `pnpm audit` — transitive 취약점은 `fe/package.json` `pnpm.overrides`·`patchedDependencies` 정본. 상세·미해결 `uuid`: [`.claude/knowledge/monorepo.md`](./.claude/knowledge/monorepo.md) §pnpm 의존성 보안 |
| **`@repo/api` 변경 시** | **양쪽 tsc 모두 통과** 필수 |

- **CI 강제 검증 (`.gitlab-ci.yml`)**:
  - `verify_admin` — MR 트리거 시 `webAdmin lint + type-check + test:run`
  - `verify_app` — MR 트리거 시 `appUser type-check + lint + test:run`
  - `review:ai` — MR 자동 AI 리뷰 (Claude Code)
  - `e2e_admin` — **수동 트리거** (when: manual, MR 한정): webAdmin Playwright E2E. 앱 기동·환경 변수 필요로 자동 실행 제외
  - 어느 하나라도 실패하면 MR 머지 차단
  - **develop/main 푸시 파이프라인은 `build_web_*` → `deploy_web_*` 만** (verify·e2e·review 없음 — 검증은 MR 단계에서 끝남. develop/main 은 보호 브랜치로 MR 머지로만 진입)
- **로컬 git hook (lefthook)** — `lefthook.yml` 정본:
  - `pre-commit` (parallel): staged 파일 — `lint-webadmin`·`lint-appuser` 는 **Prettier(`--write`) + ESLint(`--fix`)** 순차(`scripts/eslint-{webadmin,appuser}-staged.mjs` 한 프로세스 — parallel 유지하며 동시 쓰기 경쟁 회피), `lint-packages` 는 ESLint만(`scripts/eslint-packages-staged.mjs`, webAdmin ESLint 룰, 루트 Prettier 포맷 대상 아님). `stage_fixed: true`. 수동 전체 포맷은 `pnpm -F webAdmin format` / `pnpm -F appUser format`
  - `pre-push`: `pnpm type-check` (`pnpm -r --parallel run type-check` — webAdmin · appUser · packages/api · packages/common-code · packages/icons)
  - 설치: `pnpm install` 시 root `prepare` 가 `lefthook install` 자동 실행 — `fe/.git/hooks/` 에 sync
  - 우회 (`git commit --no-verify`): 로컬만 우회 가능, CI 의 verify_* 가 동일 검증을 다시 강제하므로 결국 막힘 — **상시 사용 금지**
- **PostToolUse hook** (`.claude/hooks/`) — Claude Code 세션 전용. lefthook과 별개:
  - `lint-on-edit.mjs` — 파일 단위 `eslint --fix` (webAdmin·appUser 양쪽). 실패 시 작업 reject — 우회 금지.
  - `validate-nativewind.mjs` — appUser `.tsx` 파일에서 NativeWind 위반 검사 (dynamic className·arbitrary rounded·FlatList·Haptics 직접 호출 등)
- 프로젝트 전체 `type-check` 는 작업 종료 전 직접 돌린다.

## 작업 원칙 (불변)

1. **검증 통과 = 작업 완료.** lint · tsc 우회 금지.
   - `eslint-disable`, `@ts-ignore`, `@ts-expect-error` **신규 추가 금지** (기존 주석 수정은 리뷰 필요)
   - `git commit --no-verify`, `--no-gpg-sign` 금지
2. **도메인 규칙 우선순위**: 하위 `CLAUDE.md` > `webAdmin/docs/*` · `appUser/docs/*` > 글로벌 관습
3. **규약과 코드가 어긋나면** 우선 소스·`@repo/api` 타입을 정본으로 하고, 필요 시 이 파일·하위 `CLAUDE.md`·해당 `docs/*`를 갱신한다.
4. **추측 금지.** 서버 스펙·토큰명이 불확실하면 `@repo/api` 실제 타입과 팀에서 받은 `api-docs` 를 직접 확인. **SSE·세션·권한 회수**(`force-logout` `reason`·한글 `message`·회사 전환)는 **ef/server-docs/** — `fe/` 기준 상대 경로 `../server-docs/` — 아래 `docs-api/event-catalog/`(`sse-event-catalog.md`·`force-logout-reason-messages.md`), `docs-claude/policies/auth-process.md` 등과 동기화하고, 문서에 없는 reason/시나리오를 FE에서 임의 추가하지 않는다.
5. **단순함 우선.** 문제를 푸는 최소 코드만 — 단일 사용처에 투기적 추상화·요청하지 않은 기능·일어날 수 없는 시나리오용 에러처리 추가 금지. 200줄을 50줄로 줄일 수 있으면 다시 쓴다. (Karpathy: Simplicity First)
6. **정밀 변경.** 변경된 모든 줄이 사용자 요청과 1:1로 추적돼야 한다. 인접 코드 임의 "개선"·drive-by 리팩토링·따옴표/타입힌트/네이밍 임의 변경 금지, 기존 스타일 유지, 내 변경으로 미사용이 된 코드만 제거 — 단 명시적 리팩터 작업(예: roadmap 항목)은 그 작업 자체가 요청이므로 예외. (Karpathy: Surgical Changes)

## 배럴(index.ts) 및 re-export 정책

- **features · entities**: 배럴(`index.ts` 재export) **금지**. 소비처는 구체 파일 경로로 직접 import
- **shared (양쪽 앱 동일 정책)**:
  - `shared/**` 에 **디렉터리 배럴 없음** — `@/shared/ui/button`, `@/shared/components/data-grid`, `@/shared/hooks/useAlert`, `@/shared/lib/utils` 등 **소스 파일 경로만** 사용.
  - webAdmin 원래 정책이고, appUser 도 동일 정책 적용 (`appUser/src/shared/{ui,components,hooks,lib,stores,providers}/index.ts` 배럴 없음, 모든 import 가 직접 경로). 상세 근거: [webAdmin/docs/ARCHITECTURE.md](./webAdmin/docs/ARCHITECTURE.md) 규칙 3·§4.1, [appUser/docs/CONVENTION.md §4](./appUser/docs/CONVENTION.md).
  - 이유: IDE auto-import 와 일치 · Metro/Vite 모두 tree-shaking·순환 의존 회피 명확 · 모노레포 일관성.
- **re-barrel(A에서 B를 re-export) 금지**: `shared/ui`에서 `shared/components`를, features 타입에서 entities 타입을 re-export하지 않음. 소비처는 원본 모듈에서 직접 import

## 포맷 유틸 중복 (의도적 유지)

webAdmin(`shared/lib/format.ts`, date-fns 의존)과 appUser(`shared/lib/format.ts`, vanilla JS)에 전화번호·숫자·문자열 자르기(`formatPhone` · `formatNumber` · `truncate`) 포맷이 **개념상 중복**으로 존재한다 — 단 동일 구현이 아니라, webAdmin은 메서드 묶음 객체(`formatPhone.format/unformat/mask`, `formatNumber.withComma/currency/…`)·appUser는 단독 함수로 **시그니처가 다르다**. 날짜 포맷 의존성도 완전히 달라(`date-fns` vs vanilla) 파일 전체를 공유 패키지로 추출하면 한쪽이 불필요한 의존성을 가지게 되므로, 현 상태 유지가 합리적이다. 시그니처가 다른 소수 함수만을 위해 `@repo/format` 패키지를 신설하는 것은 ROI가 낮다.

## 디자인 토큰 (`@repo/design-token`)

- **단일 출처**: `packages/design-token/src/tokens/` (colors · typography · radius · shadow · zIndex — **spacing 전용 토큰 파일 없음**)
- `preset.js` → webAdmin (Web, **src 직접 참조**): 위 토큰을 Tailwind `extend`에 넣으며, typography 등 일부는 웹 표기용으로 rem 처리한다. **`preset.js` 전체가 “spacing만 px→rem”이 아니며**, **spacing 테마는 덮어쓰지 않는다**(아래 줄과 동일).
- `preset.native.cjs` → appUser (RN, **dist 산출물**): 동일 카테고리를 RN 빌드에 맞게 빌드. spacing 규약은 web과 같다.
- **Gray 스케일**: `gray-1` (#999999, 가장 밝음) ~ `gray-4` (#1A1A1A, 가장 어두움). Tailwind/Material 관례와 동일
- **Spacing**: 표준 Tailwind 스케일 (`mt-8` = 2rem = 32px, web/RN 동일) — **design-token에 spacing 테마 override 없음**(정본: `packages/design-token` preset 주석 및 [DESIGN-TOKEN-GUIDE](./webAdmin/docs/DESIGN-TOKEN-GUIDE.md) webAdmin)
- **Radius**: `none`(0) · `sm`(4) · `md`(8) · `lg`(12) · `xl`(16) · `card`(20) · `2xl`(24) · `3xl`(32) · `full`. **arbitrary `rounded-[...]` 금지**
- **토큰 변경 시 빌드**:
  - **webAdmin**: Vite 가 `preset.js` (src) 를 직접 읽으므로 별도 빌드 **불필요**. HMR 즉시 반영
  - **appUser**: Metro 는 `preset.native.cjs` (dist) 를 읽으므로 `dist/` 가 최신이어야 함. `pnpm install` 시 `prepare: "tsup"` 훅이 자동 실행되지만, **로컬에서 토큰을 라이브 편집**하는 세션에서는 `pnpm build:common` 1회 또는 `pnpm -F @repo/design-token build:watch` 병행

## `@repo/api` 모듈 추가 절차

1. `packages/api/src/modules/<name>.ts` 생성
2. `packages/api/package.json` `exports` 에 `"./<name>"` 1줄 추가
3. **appUser tsconfig 수정 불필요** — `@repo/api/*` 와일드카드가 자동 해석
4. BIZ_ERROR_CODES 추가 시 `packages/api/src/constants.ts` 에 코드 등록
5. 소비처 import: `import { ... } from '@repo/api/<name>'`
6. **webAdmin(Vite)** 는 `package.json exports` 로 해석, **appUser(Metro)** 는 `tsconfig paths` 로 해석 — 둘 다 자동이지만 해석 방식이 다름을 기억할 것
7. **타입은 OpenAPI 생성물에서 파생** — 요청 = `Pick<components['schemas'][...]>` + 리터럴 보강, 응답/DTO = FE 모양 유지 + 키 가드(`types/openapi-guard.ts`). 앱에서 `packages/api/src/generated/` 직접 import **금지**. 서버 배포 후 갱신: `pnpm openapi`(fetch+검사+재생성) → `pnpm type-check`. 상세: [packages/api/README.md §OpenAPI codegen](./packages/api/README.md)

### API 함수 헬퍼

| 헬퍼 | 내부 URL 빌더 | 용도 |
|------|--------------|------|
| **`apiPost<T>(ep, body?, opts?)`** | `buildApiUrl` → `/web/v1/...` · `/app/v1/...` | 대부분의 비즈니스 API |
| **`apiPostSys<T>(ep, body?, version?)`** | `buildSysApiUrl` → `/sys/v1/...` | 플랫폼 독립 시스템 공통 API |
| **`apiPostBlob(ep, body?, opts?)`** | `buildApiUrl` | 엑셀/파일 다운로드 (Blob 반환) |
| **`apiPostFormData<T>(ep, file, body?, opts?)`** | `buildApiUrl` | 엑셀/파일 업로드 (multipart FormData) |

> `opts?: { version?: ApiVersion }` (apiPostSys는 `version?: ApiVersion`) — API 버전 오버라이드용 선택적 파라미터. 대부분의 호출에서 생략.

- **SSE** (webAdmin `useNotificationSSE`만): 스트림이라 위 헬퍼 불가. `POST /sys/v1/sse/connect` — `buildSysApiUrl` + `getApiConfig` 조립은 **`@/shared/config/api`** 경유 · `@microsoft/fetch-event-source` + Bearer.

- **모든** API 함수는 위 4종 헬퍼로 1줄 arrow expression 작성 (**SSE 제외**)
- `getHttpClient().post<ServerResponse<T>>` + `.data.data!` / `requireData()` 직접 사용 **금지**
- `postExcelBlob` / `uploadExcelMultipart` 직접 import **금지** — `apiPostBlob` / `apiPostFormData` 사용
- 상세 절차: 위 §`@repo/api` 모듈 추가 절차 참고

## `@repo/common-code` (공통코드 공유 패키지)

- **위치**: `packages/common-code/` — webAdmin · appUser 공유 Zustand store + hooks. **빌드 없음** (`exports` 가 `src/*.ts` 직접 참조)
- **공개 export** (`package.json`): `.` · `./store` · `./actions` · `./useCodeList`
- **훅 API**:
  - `useCodeList(codeType, excludeDisplayN?)` → `{ data, list, map, isLoading }` — `data`/`map`은 항상 전체. `excludeDisplayN === true`이면 `list`에서만 `displayYn: 'N'` 제외
- **액션** (`actions.ts`): `fetchCommonCodes` · `refresh` · `refreshAndReload` · `resetCommonCodes`
- **엄수**: `entities/commonCode/*` 직접 import **금지**. **반드시 `@repo/common-code`** 경유
- 그리드 유틸에 코드명 필요 시: `Object.fromEntries(list.map(o => [o.value, o.label]))` 맵을 **파라미터로 주입** (FSD 위반 방지)
- `peerDependencies`: `react` · `zustand` — 호스트 앱 singleton 공유 유지

## 필드명 규칙 (서버 API 기준)

- **시각·타임스탬프** 필드는 **`*At`**: `regAt`, `modAt`, `issuedAt` 등 (`@repo/api` 타입과 동일)
- **달력 날짜만(YYYYMMDD 등)** 인 비즈니스 필드는 **`*Date` 유지** — 아래와 서버·api가 정합 (`*At`로 바꾸지 않음)
- 예: `startDate`, `endDate`, `eventDeadlineDate`, `registrationDeadlineDate`, `inviteDeadlineDate`, `lastAnswerDate`

## 한국어 용어 통일

UI 텍스트·주석·문서에서 아래 매핑을 반드시 준수한다. **영문 식별자(`clientNo`, `participation_status`, `userClientNo`, `MEMBER` 등)·약관 원문·TypeScript "type" 기술용어는 변경 금지**.

| # | 기존 (금지) | → 신규 (필수) |
|---|------------|--------------|
| 1 | 고객사 | 회사 |
| 2 | 부서 | 조직 |
| 3 | 타입 (비즈 문맥) | 유형 |
| 4 | 멤버 | 구성원 |
| 5 | 참여 / 참여자 | 참가 / 참가자 |
| 6 | 참가자이름 / 참여 이름 | 참가자명(별명) |
| 7 | 대표자명 | 대표자 성명 |
| 8 | 대표 전화번호 / 대표 연락처 | 대표전화번호 |

## 자주 쓰는 경로

- tokens: `packages/design-token/src/tokens/`
- API 클라이언트: `packages/api/src/modules/`
- 공통코드: `packages/common-code/src/`
- 아이콘: `packages/icons/src/` (SVG → React 컴포넌트, 공통코드 매핑 아이콘 포함) — 사용 패턴: [packages/icons/README.md](./packages/icons/README.md) · [webAdmin/docs/ARCHITECTURE.md §7](./webAdmin/docs/ARCHITECTURE.md)
- 로컬 목 API는 팀에서 별도 제공하는 경우에만 사용한다. 현재 `fe/` 워크스페이스에는 mock 패키지가 없다.

## 하위 CLAUDE.md

- [`webAdmin/CLAUDE.md`](./webAdmin/CLAUDE.md) — Phase 4 도메인 네스팅, 인증·토큰, 알림, UserRole
- [`appUser/CLAUDE.md`](./appUser/CLAUDE.md) — NativeWind 강제 규칙, Provider 순서, UX 인프라, Step 플로우

## 참고 (보조 레퍼런스)

Claude Code 프로젝트 설정 전체 목록: [`.claude/README.md`](./.claude/README.md).  
주제별 팩트·도구 절차: [`.claude/knowledge/README.md`](./.claude/knowledge/README.md), 세션 종료 의례: [`.claude/commands/compound.md`](./.claude/commands/compound.md).
