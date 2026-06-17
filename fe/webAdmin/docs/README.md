# webAdmin 문서

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [webAdmin/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

**공유 패키지**: [@repo/design-token README](../../packages/design-token/README.md), [@repo/api README](../../packages/api/README.md), [@repo/icons README](../../packages/icons/README.md)

**Claude Code**: 모노레포 루트 [`.claude/README.md`](../../.claude/README.md) — 에이전트·스킬·훅·knowledge 인덱스

## 코드베이스와의 대응

아래 표는 `fe/webAdmin` 소스·`package.json` 명령을 정본으로 한다. 불일치 시 소스를 우선하고 표를 수정한다.

| 항목 | 정본(소스/명령) | 문서 |
|------|----------------|------|
| 진입 | `src/main.tsx` → `AppProviders`(`src/app/providers/index.tsx`) → `router`(`src/app/router/router.ts`) | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §2.2 |
| 프로바이더 트리 | `AppProviders`(`src/app/providers/index.tsx`): `ErrorBoundary` → `QueryProvider` → `AuthInit` → `CommonCodeProvider` → `MaskingSessionProvider` → `NotificationInit` → `TooltipProvider` → `{children}` + `MaskingAuthHost` + `AlertProvider`. **`RouterProvider`는 `main.tsx`에서 `AppProviders`의 `children`으로 전달**. **`SystemErrorPage`는 `routes/__root.tsx`** (`RouterProvider` 안) | FRONTEND §2.2 |
| Jest | `package.json` jest **30.3.x** · `ts-jest` **29.4** · `src/**/*.{test,spec}.{ts,tsx}` | [TESTING-GUIDE.md](./TESTING-GUIDE.md) |
| 단위 스위트 / 케이스 | 파일 **119** · 케이스 **892** (`pnpm -F webAdmin test:run`) | TESTING-GUIDE §2.1·§8 |
| Playwright | spec **35** (`e2e/*.spec.ts` 고유 파일) · `baseURL` **http://localhost:8001** · 전체 `pnpm e2e` 요약 [TESTING-GUIDE §7.3.1](./TESTING-GUIDE.md) | [TESTING-GUIDE.md](./TESTING-GUIDE.md) §7 |
| dev 서버 | Vite `localhost:8001` (`package.json` `"dev"`) | [SETUP-GUIDE.md](./SETUP-GUIDE.md) |
| devDep `postcss` | **8.5.15** (Tailwind; transitive audit는 `fe/package.json` `pnpm.overrides`) | [SETUP-GUIDE.md §Transitive 보안](./SETUP-GUIDE.md) |
| API 계약 | **OpenAPI**(정본) ↔ `@repo/api/src/modules` ↔ 화면 · server-docs HTML은 URL·에러코드 보조. 모듈 타입은 codegen 파생(요청 Pick·응답 키 가드 — [packages/api/README §OpenAPI codegen](../../packages/api/README.md)) | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §4 · `fe` 루트 `pnpm openapi` |
| FSD·트리·DataGrid | `src/**` 레이아웃·`routes/_authenticated/**`·`routes/terms/`(공개 약관)·`app/router/guards` 등 | [ARCHITECTURE.md](./ARCHITECTURE.md) (§5 `src/` 트리 — **요약**, 상세는 소스) |
| UI·PR·Tailwind | `shared/ui`·`shared/components`·`tailwind.config.js` | [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) |

---

## Quick Start for New Members

### 처음 30분에 읽을 것 (필수)

아래 순서로 읽으면 코드베이스를 가장 빠르게 파악할 수 있습니다.

1. **[CLAUDE.md](../CLAUDE.md)** — 검증 명령, 도메인 네스팅·mutation·인증·공통코드 핵심 규칙(always-on)
2. **[ARCHITECTURE.md](./ARCHITECTURE.md) §2~5** — FSD 핵심 규칙, 레이어 책임, 파일 배치 기준, `src/` 트리 요약
3. **[COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md)** — `shared/ui`·`shared/components`, DataGrid·Tailwind 패턴
4. **[FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §2** — `main.tsx`·Provider·Router·`SystemErrorPage` 진입 순서

### 필요할 때 참고할 것

| 상황 | 문서 |
|------|------|
| 새 feature·서브도메인 추가 | [ARCHITECTURE.md](./ARCHITECTURE.md) §2·§4 · [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §3·§5 |
| API 연동·에러 처리·mutation | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §4·§7 |
| 폼 검증 (Zod + RHF) | [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) |
| 공통코드·guest 코드 | [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md) |
| 디자인 토큰·Tailwind | [DESIGN-TOKEN-GUIDE.md](./DESIGN-TOKEN-GUIDE.md) |
| 인증·토큰·다탭·SSE 알림 | [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) §4 (인증·에러) · `fe/.claude/knowledge/auth.md` |
| 도메인별 화면 플로우 (행사·회사 등) | [ARCHITECTURE.md](./ARCHITECTURE.md) §8 |
| Jest·Playwright | [TESTING-GUIDE.md](./TESTING-GUIDE.md) |
| 로컬 셋업·환경 변수 | [SETUP-GUIDE.md](./SETUP-GUIDE.md) |

---

## 이 폴더 문서 목록

| 문서 | 설명 |
|------|------|
| [ARCHITECTURE.md](./ARCHITECTURE.md) | FSD 아키텍처, 파일 구조, 도메인 플로우 |
| [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) | API 호출, 에러 처리, 인증 |
| [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) | DataGrid, Tailwind, 공통 컴포넌트 |
| [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md) | 공통코드 (`@repo/common-code`) `useCodeList`·비인증 guest 코드 |
| [DESIGN-TOKEN-GUIDE.md](./DESIGN-TOKEN-GUIDE.md) | 디자인 토큰 사용법 (원천은 [@repo/design-token](../../packages/design-token/README.md)) |
| [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) | Zod + RHF; 필드 에러 `@/shared/lib/fieldErrorUtils`; 스키마 co-location(§2.6); **`<form>` Enter/제출** — 페이지·검색·Popup별 `onSubmit` (§2.5.1, `validateSearch` GET 오염 주의) |
| [SETUP-GUIDE.md](./SETUP-GUIDE.md) | 개발 환경 설정 |
| [TESTING-GUIDE.md](./TESTING-GUIDE.md) | Jest 30.x — `webAdmin/src` 기준 `*.{test,spec}.{ts,tsx}`; Playwright **스펙 35개** (도메인별 UI 변이 `ui-event-{schedule,option,transport,member}`·`ui-company`·`ui-company-orgnz`·`api-full-lifecycle`·`role-screen-tour`·`terms-reagree`·`notification-panel` 등) |

**문서·코드 정합**: 구조·경로·`main`/`router`는 **소스가 정본**이다. **webAdmin `shared/*`에는 배럴(`index.ts` 재export) 없음** — `@/shared/ui/button`, `@/shared/components/data-grid`, `@/shared/hooks/useAlert`, `@/shared/lib/validation/auth`, `@/shared/lib/fieldErrorUtils` 등 구체 파일만 사용. **API 필드·DTO는 OpenAPI 정본** → `@repo/api` → 화면; server-docs HTML이 구버전이면 OpenAPI를 따른다. 배포 전 `pnpm -F webAdmin exec tsc -b`·`pnpm -F webAdmin lint`·필요 시 `pnpm -F webAdmin test:run` 권장. E2E 스펙을 수정했다면 `pnpm type-check:admin:e2e` 추가. OpenAPI 갱신: `fe` 루트 `pnpm openapi` → `scripts/output/api-openapi-verify.md`.
