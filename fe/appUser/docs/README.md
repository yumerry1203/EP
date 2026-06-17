# appUser (moggoji/모꼬지) 문서

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

**공유 패키지**: [@repo/design-token README](../../packages/design-token/README.md), [@repo/api README](../../packages/api/README.md), [@repo/icons README](../../packages/icons/README.md)

**Claude Code**: 모노레포 루트 [`.claude/README.md`](../../.claude/README.md) — 에이전트·스킬·훅·knowledge 인덱스

**API 스펙 대조(선택)**: 모노레포 루트(`fe/`)에서 `pnpm openapi` — `@repo/api` BIZ 엔드포인트·요청 필드 vs Gateway `v3/api-docs` (출력: [`fe/scripts/output/api-openapi-verify.md`](../../scripts/output/api-openapi-verify.md), 동명 [`api-openapi-verify.json`](../../scripts/output/api-openapi-verify.json)).

**로그인·디바이스 ID·Step**: [ARCHITECTURE.md](./ARCHITECTURE.md) §8, [SETUP-GUIDE.md](./SETUP-GUIDE.md) §4.4 (`APP_PLATFORM` vs `Platform.OS`, `deviceId` 정책, Step 화면 표)

## 코드베이스와의 대응

아래 표는 `fe/appUser` 소스·`package.json` 명령을 정본으로 한다. 불일치 시 소스를 우선하고 표를 수정한다.

| 항목 | 정본(소스/명령) | 문서 |
|------|----------------|------|
| 진입 | `app/_layout.tsx` → `GestureHandlerRootView` → `ErrorBoundary` → `KeyboardProvider` → `QueryClientProvider` → `BottomSheetModalProvider` → `RootLayoutContent` | [ARCHITECTURE.md §2-A](./ARCHITECTURE.md#2-a-provider-계층-구조) |
| 프로바이더 트리 | `GestureHandlerRootView` → `ErrorBoundary` → `KeyboardProvider`(`preserveEdgeToEdge`) → `QueryClientProvider` → `BottomSheetModalProvider` → `RootLayoutContent`(`Stack`·`StatusBar`·`ToastProvider`·`AlertProvider`·`SystemErrorPage`·`NumericKeyboardAccessory`) | ARCHITECTURE §2-A (위와 동일) |
| 라우팅 구조 | `app/` 파일 기반 (Expo Router) · `(auth)/` 비인증 · `(app)/` 인증(탭 4개) | [ARCHITECTURE.md §6](./ARCHITECTURE.md#6-expo-router-라우팅-구조) |
| Light FSD 구조 | `src/core/` · `src/entities/` · `src/features/` · `src/shared/` | [ARCHITECTURE.md §3~5](./ARCHITECTURE.md#3-light-fsd-아키텍처) |
| Jest | `package.json` jest **29.7** · jest-expo **55.0.16** · `src/**/*.{test,spec}.{ts,tsx}` · watch 모드: `pnpm test:watch:app` (루트) / `pnpm test:watch` (앱 단독) | — |
| Metro 번들러 | `pnpm dev:app` (`appUser`의 `start`) · `pnpm dev:app:clear` (캐시 클리어) | [SETUP-GUIDE.md](./SETUP-GUIDE.md) |
| Transitive audit | Expo·Metro·`xcode` 체인 — FE 소스 직접 import 없음 · `fe/package.json` `pnpm.overrides` | [SETUP-GUIDE.md §2.4](./SETUP-GUIDE.md) |
| API 계약 | `server-docs`/OpenAPI ↔ `packages/api/src/modules` ↔ 화면 `@repo/api/*` 직접 import. 모듈 타입은 codegen 파생(요청 Pick·응답 키 가드 — [packages/api/README §OpenAPI codegen](../../packages/api/README.md)). 앱에서 `generated/` 직접 import 금지 | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) · (선택) `fe` 루트 `pnpm openapi` |
| UI·NativeWind | `shared/ui/` · `shared/components/` · `tailwind.config.js` (`preset.native.cjs`) | [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) |
| EAS 빌드·배포 | `eas.json` + `app.config.js` · `pnpm -F appUser build:dev` / `build:preview` / `build:prod` | [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) |

---

## Quick Start for New Members

### 처음 30분에 읽을 것 (필수)

아래 순서로 읽으면 코드베이스를 가장 빠르게 파악할 수 있습니다.

1. **[CLAUDE.md](../CLAUDE.md)** — 프로젝트 전체 규칙, 검증 명령어, NativeWind 강제 규칙
2. **[CONVENTION.md](./CONVENTION.md)** — 코드 컨벤션 (네이밍, import 순서, 금지 패턴, 스타일링 규칙)
3. **[ARCHITECTURE.md](./ARCHITECTURE.md) §1~5** — Light FSD 구조, 레이어별 책임, 실제 폴더 구조
4. **[COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md)** — shared/ui·shared/components API, 디자인 토큰

### 필요할 때 참고할 것

| 상황 | 문서 |
|------|------|
| 새 feature/화면 개발 | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §3~7 |
| 폼 검증 추가 (Zod + RHF) | [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) |
| 공통코드 사용 | [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md) |
| 디자인 토큰·NativeWind 스타일 | [DESIGN-TOKEN-GUIDE.md](./DESIGN-TOKEN-GUIDE.md) |
| Expo Go·Dev Build·EAS 빌드 | [expo/README.md](./expo/README.md) |
| 스토어 배포·계정 관리 | [APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md) |
| 인증 플로우·Step 시스템 | [ARCHITECTURE.md](./ARCHITECTURE.md) §8 |
| 라우팅·탭 구조 | [ARCHITECTURE.md](./ARCHITECTURE.md) §6 |
| API 연동 패턴 | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §4 |
| 개발 환경 셋업 | [SETUP-GUIDE.md](./SETUP-GUIDE.md) |
| EAS 빌드·배포 | [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) |

---

## 이 폴더 문서 목록

| 문서 | 설명 |
|------|------|
| [SETUP-GUIDE.md](./SETUP-GUIDE.md) | Expo, EAS, 환경변수 (APP_PLATFORM, API_BASE_URL) |
| [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) | CI vs EAS, OTA·preview, 릴리즈, EXPO_TOKEN, 테스트 전략 |
| [APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md) | 스토어 등록·바이너리·버전 정책·EAS Submit·키 관리 (배포 리드용) |
| [APPUSER-DEV-WORKFLOW.md](./APPUSER-DEV-WORKFLOW.md) | Dev Build 전환 후 실전 개발 프로세스 워크플로우 |
| [ARCHITECTURE.md](./ARCHITECTURE.md) | Light FSD, 라우팅, 인증 |
| [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) | API, 폼, 네비게이션, 폼 검증 (Zod+RHF), 공통코드 |
| [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) | shared/ui·shared/components 컴포넌트, 디자인 토큰 |
| [DESIGN-TOKEN-GUIDE.md](./DESIGN-TOKEN-GUIDE.md) | appUser 디자인 토큰 상세 사용법 (NativeWind preset, Typography, 색상) |
| [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md) | `@repo/common-code` useCodeList 사용법 |
| [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) | Zod + React Hook Form 폼 검증 패턴 상세 |
| [CONVENTION.md](./CONVENTION.md) | 코드 컨벤션 |
| [expo/README.md](./expo/README.md) | Expo 가이드 인덱스 (Expo Go · Dev Build · EAS Build · EAS Update · Xcode · Apple/Google 설정 · 자격증명) |
