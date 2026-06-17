# 프론트엔드 개발 가이드

> **대상 독자**: 프론트엔드 개발자  
> **목적**: 프로젝트 인수인계 및 개발 규약  
>
> **정본:** `fe/webAdmin/package.json`, `tsconfig.json` / `tsconfig.app.json`, `fe/webAdmin/src/**` — 불일치 시 소스가 우선.

---

## 📚 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [애플리케이션 진입 순서](#2-애플리케이션-진입-순서)
3. [FSD 아키텍처 이해하기](#3-fsd-아키텍처-이해하기)
4. [API 호출 플로우](#4-api-호출-플로우) (※ [4.5 인증 플로우·가드](#45-인증-플로우-및-가드) · [4.7 PII 마스킹 해제](#47-pii-마스킹-해제-세션캐시-동기화))
5. [실제 개발 예시](#5-실제-개발-예시)
6. [코드 컨벤션](#6-코드-컨벤션)
7. [공통 패턴](#7-공통-패턴) (※ [7.3 서버 페이지네이션](#73-서버-페이지네이션-표준-패턴-uselistpagination) · [7.3.1 모달+서버목록 패턴](#731-모달--서버-목록--datagrid-패턴-useserverpageddridprops) · [7.4 queryKey·도메인 무효화 SSOT](#74-querykey-위치와-도메인-무효화-ssot) · [7.6 전화번호 unformat](#76-전화번호-unformat--formatphoneunformat) · [7.7 파일 다운로드](#77-파일-다운로드--downloadblob--useexceldownload) · [7.8 확인·완료 다이얼로그](#78-확인완료-다이얼로그-패턴-useconfirmdialog--usesuccessdialog))
8. [자주 묻는 질문](#8-자주-묻는-질문)

---

## 1. 프로젝트 개요

### 1.1 기술 스택

스택 정본: `webAdmin/package.json` · [webAdmin/README.md](../README.md). React 19 + TS / TanStack Router·Query v5 / Zustand v5 / Tailwind + shadcn/ui / Axios / RHF + Zod / FSD.

- **폼 검증·필드 에러**: [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) + `@/shared/lib/fieldErrorUtils`
- **날짜**: UI/API 문자열 포맷은 `@/shared/lib/format` (`formatDate`) — 별도 `dateUtils.ts` 없음; 가산·기간 계산은 `format.ts` 또는 `date-fns` 직접

### 1.2 프로젝트 구조

레이어 트리·파일 배치 정본: [ARCHITECTURE.md §5](./ARCHITECTURE.md) · 소스 `webAdmin/src/**`. (`app`·`routes`·`widgets`·`features`·`entities`·`shared` / API 명세는 `../server-docs/docs-api/`)

### 1.3 Gateway 패턴

URL 패턴 `/{clientType}/{version}/{endpoint}` (예: `/web/v1/login`, `/sys/v1/sse/connect`). 조립은 **`shared/config/api.ts`의 `buildApiUrl()`** — 헬퍼 시그니처: [knowledge/api.md](../../.claude/knowledge/api.md).

---

## 2. 애플리케이션 진입 순서

### 2.1 전체 흐름도

```
1. 브라우저가 index.html 로드
   ↓
2. main.tsx 실행
   ↓
3. AppProviders로 감싸기 (React Query, Router 등)
   ↓
4. RouterProvider로 라우팅 시작
   ↓
5. 사용자가 URL 접근 → 해당 페이지 컴포넌트 렌더링
   ↓
6. 페이지 컴포넌트에서 API 호출 (React Query)
   ↓
7. API 응답 받아서 UI 업데이트
```

### 2.2 단계별 상세 (소스 정본)

| 단계 | 정본 소스 | L4 레퍼런스 |
|------|-----------|-------------|
| main.tsx 마운트 | `src/main.tsx` | [CLAUDE.md §앱 마운트](../CLAUDE.md) |
| AppProviders 순서 | `src/app/providers/index.tsx` · `routes/__root.tsx` | [ARCHITECTURE.md §8](./ARCHITECTURE.md) |
| AuthInit·다탭 동기화 | `src/app/providers/AuthInit.tsx` | [ARCHITECTURE.md §8](./ARCHITECTURE.md) · [knowledge/auth.md](../../.claude/knowledge/auth.md) |
| QueryProvider·전역 에러 | `src/app/providers/QueryProvider.tsx` · `shared/config/query-client.ts` | §4.1 플로우 · `classifySystemError.test.ts` |
| Router·가드 | `src/app/router/router.ts` · `src/routes/` | [ARCHITECTURE.md §2·§5](./ARCHITECTURE.md) |

**Provider 마운트 순서 (요약)**: `ErrorBoundary` → `QueryProvider` → `AuthInit` → `CommonCodeProvider` → `MaskingSessionProvider` → `NotificationInit` → `TooltipProvider` → `RouterProvider` + `MaskingAuthHost` + `AlertProvider`. `SystemErrorPage`는 `routes/__root.tsx` `RootComponent`에 마운트.

**시스템 에러 UI 분기**: `NETWORK_ERROR`/`5xx` → `SystemErrorPage` · 4xx+message → `AlertProvider` · 인증 에러 → 인터셉터. 검증: `query-client.system-error.test.tsx` · E2E `e2e/system-error-pages.spec.ts`.

**라우트·cross-domain**: [ARCHITECTURE.md §2.B·§3](./ARCHITECTURE.md). `<form>` Enter GET 오염: [FORM_VALIDATION_GUIDE §2.5.1](./FORM_VALIDATION_GUIDE.md).

---

## 3. FSD 아키텍처 이해하기

> **레이어·의존성·import 표·파일 배치 정본**: [ARCHITECTURE.md §2·§3·§5](./ARCHITECTURE.md) · [CLAUDE.md §도메인 네스팅](../CLAUDE.md) · [knowledge/webadmin.md](../../.claude/knowledge/webadmin.md). 공통코드: [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md).

### 3.4 API 분리 전략 (`@repo/api` 직접 import)

> **`api/` 앱 내 폴더 없음**. `@repo/api/*` 모듈을 entities/features에서 직접 import한다. (정본 구현: `entities/auth/useGetMe.ts` · `features/auth/login/useLogin.ts`)

| 레이어 | 파일 위치 | 책임 | 규칙 |
|--------|-----------|------|------|
| **Entities** (Read) | `entities/*/*.ts` (flat) | `useQuery` 조회만 | `@repo/api/*` 직접 import. `getHttpClient()` 직접 사용 금지(Excel/파일 포함) |
| **Features** (Write/Action) | `features/<domain>/<sub-feature>/use*.ts` | mutation·비즈 로직 | `@repo/api/*` 직접 import. `buildApiUrl()` 직접 사용 불필요(패키지 내부 처리) |

**`ME_QUERY_KEY` / `meQueryKey(authEpoch)` 패턴**: `useGetMe`는 `queryKey: meQueryKey(authEpoch)`(하드코딩 `['auth','context']` 금지)·`staleTime: 0`·`refetchOnMount: 'always'`. 무효화는 prefix 상수 `ME_QUERY_KEY`로 `invalidateQueries`(모든 epoch 매칭). authEpoch 격리 정본: §7.4.

---

## 4. API 호출 플로우

**계약·경로 1:1 점검** — **필드명·요청/응답 DTO는 Gateway OpenAPI가 정본** (`fe` 루트 `pnpm openapi` — fresh fetch+검사+타입 재생성 → `scripts/output/api-openapi-verify.json`). `@repo/api/src/modules`·화면은 OpenAPI와 맞춘다. `ef/server-docs/docs-api/**/*Controller.html`은 URL·업무 설명·에러코드 참고용이며, HTML TypeScript 블록이 구버전인 경우가 있다. (브라우저·탭 전용·인증·세션·강제 로그아웃은 `ef/server-docs` `docs-claude/policies/auth-process.md`·`docs-api/event-catalog/`·[ARCHITECTURE.md](./ARCHITECTURE.md)·[`.claude/knowledge/auth.md`](../../.claude/knowledge/auth.md)·본 가이드 Q&A)

### 4.1 전체 플로우 다이어그램

호출 체인 (정본 `useLogin.ts`): **UI(핸들러만 호출)** → **feature 훅**(`useMutation`+try/catch·`getApiErrorMessage`·alert 소유) → **API 함수**(`@repo/api/*`, `apiPost`·비밀번호 평문 HTTPS) → **HTTP Client**(요청 인터셉터 토큰 자동 추가·응답 인터셉터 에러 변환·401 refresh) → **Gateway→Backend** → **응답 처리**(성공/실패 모두 훅 내부). 패턴 정본: [COMPONENT-GUIDE § Rule 1-6](./COMPONENT-GUIDE.md#-rule-1-6-custom-hooks는-별도-파일로-분리).

### 4.2 buildApiUrl · API_CONFIG

**정본**: `src/shared/config/api.ts` (`clientType: 'web'`). URL·헬퍼 시그니처: [knowledge/api.md](../../.claude/knowledge/api.md) · `fe/CLAUDE.md` §@repo/api.

### 4.3 HTTP 클라이언트 및 표준 헬퍼

**정본**: `@repo/api` 모듈 + `app/api/setup.ts`(`setupApi`). `apiPost`·`apiPostBlob`·`apiPostFormData`만 — `getHttpClient().post` 직접 호출 금지.

인증·토큰·refresh·다탭·`getApiRequestAbortSignal`: [knowledge/auth.md](../../.claude/knowledge/auth.md) · [ARCHITECTURE.md §8](./ARCHITECTURE.md).

### 4.4 서버 응답 형식

모든 API 응답은 다음 형식을 따릅니다:

```typescript
{
  code: number,        // 1 = 성공, 그 외 = 에러
  message: string,     // 응답 메시지
  data: T | null       // 실제 데이터 (성공 시)
}
```

- **성공** (예: 로그인 `LOGIN_COMPLETE`): `code: 1`, `message: "OK"`, `data`에 `type`·user/client 식별자·`accessToken`·`refreshToken`·`expiresInSeconds`·`issuedAt`·`termsReagreeRequired`. CLIENT_SELECT 시: `type`·`tempToken`·`tempTokenExpiresInSeconds`·`clientList`. DTO 정본: OpenAPI · `@repo/api/auth` · `../server-docs/docs-api/biz/login/loginController.html`.
- **에러**: `code`(≠1, 예 `31002`), 서버 `message`, `data: null`.

### 4.5 인증 플로우 및 가드

- **플로우 요약**: 비인증 → `/`(로그인). 로그인 성공 시 `stepNo === 2`이면 스토어에 user·tempToken 저장 후 `/auth/select-client`, 그 외(`stepNo === 99`)는 `termsReagreeRequired` 체크 → true면 `/auth/terms-reagree`, 그 외 일반 사용자(`USER` 또는 서버 단축 코드 `U`)는 `/auth/result/access`, 나머지는 `/event/list`. 조직 선택 후 `getSelectClient`(`POST /step/getSelectClient`) 성공 시에도 `applySelectClientSuccess` → **`refreshAuthContextFromServer()`**(`features/auth/refreshAuthContext.ts`)로 `getUserContext`를 반영한 뒤 동일한 권한별 이동. **헤더 조직 전환**은 `POST /step/getSwitchClient` 성공 시 `applySwitchClientSuccess`(`features/auth/login/useLogin.ts`) — `setTokens` 후 **`getUserContextAfterSwitchWithRetry`**(레이트리밋 시 백오프, 최대 5회) → 성공 시 `setAuth` + `setQueryData(meQueryKey(authEpoch))`·약관 처리 뒤 **`/event/list`로 이동**(일반 관리자 플로우). `getUserContext`가 끝까지 실패해도 응답 `stepData`가 로그인 완료 형태면 **구 토큰으로 롤백하지 않고** `setAuth` + `invalidateQueries(ME_QUERY_KEY)` 후 동일 동선. 동일 회사 선택 시 `31006 SAME_CLIENT_SWITCH` 에러. 조직 선택 페이지(`/auth/select-client`)는 스토어 `user.id`로 userNo 조회(쿼리 없음, 새로고침 유지). `/_authenticated` 진입 시 `authenticatedLayoutGuard`: 미인증 → `/`, 조직 미선택 → `/auth/select-client`. 401 시 `POST /session/refresh` 시도 후 실패하면 로그아웃(`POST /session/logout`) 처리 후 `/`.
- **세션 UI 동기화**: `LoginStepResponseV1` stepData만으로는 `orgnzName` 등이 비어 있을 수 있다. **로그인 완료·조직 선택** 경로는 `refreshAuthContextFromServer()`로 `POST /session/getUserContext` → React Query `meQueryKey(authEpoch)` 반영 + `syncFromMe`(실패 시 `invalidateQueries(ME_QUERY_KEY)`). **헤더 조직 전환**은 `applySwitchClientSuccess` 안에서 위와 같은 `getUserContext` 재시도·성공 시 `setQueryData`, **완전 실패 폴백**에서만 `invalidateQueries(ME_QUERY_KEY)`로 `useGetMe` 재조회를 유도한다. `useGetMe`는 자체적으로 `staleTime: 0` + `refetchOnMount: 'always'`를 설정하므로 페이지 진입 시 항상 백그라운드 refetch된다.
- **약관 재동의**: 로그인·조직선택 응답 `termsReagreeRequired: true` → `pendingReagreeTermsList`(스토어, persist) 저장 → `/auth/terms-reagree`. 페이지에서 `getTermsDetail` 병렬 조회 → 체크 → `insertAgreeTerms` → `setPendingReagreeTerms(null)` → 권한별 이동. 상세: [아키텍처 문서 - 약관 재동의 플로우](./ARCHITECTURE.md)
- **동기 인증 상태**: 라우트 가드·beforeLoad에서 인증 여부가 필요하면 **`app/router/guards`의 `getAuthStateSync()`만 사용**. localStorage 직접 파싱 금지(단일 진입점).
- **가드**: `authGuard`(인증 필요 페이지), `guestGuard`(로그인 페이지), `authenticatedLayoutGuard`(_authenticated 레이아웃). 모두 `getAuthStateSync()` 기반. 인증 상태 쓰기는 `entities/auth/store`의 `setAuth`·`clearAuth`·`setPendingReagreeTerms`만 사용.

### 4.6 실서버 연동 시 수정 사항

Bearer 토큰 기반 유지. 인증 방식 변경 시 건드릴 파일·내용은 실서버 개발자와 협의 시 정리.

### 4.7 PII 마스킹 해제 세션·캐시 동기화

개인정보 필드 마스킹/평문은 **서버 세션(마스킹 해제 권한)** 과 `@Masking` 응답 정책으로 결정된다. webAdmin은 **권한 발급·회수 API를 먼저** 호출하고, **성공한 뒤** 로컬 세션과 화면 데이터를 맞춘다.

**관련 코드**

- `@repo/api/pii-mask-unlock`: `grantMaskUnlock`, `revokeMaskUnlock`
- `src/features/masking/useMaskingToggle.ts` — MU 인증·사유·토글
- `src/features/masking/useRequireMaskingAuth.ts` — 보호 페이지/팝업의 **마운트 가드** 훅
- `src/features/masking/useMaskingEnabled.ts` — 세션 활성 여부 wrapper (다른 features는 이 훅으로만 접근. `entities/masking/store` 직접 import는 `*_CROSS_DOMAIN_STORE_BAN` 위반)
- `src/features/masking/maskingAuthHostStore.ts` — 가드 트리거 ↔ 호스트 연결 store
- `src/features/masking/ui/MaskingAuthHost.tsx` — 글로벌 단일 인증 팝업 호스트(AppProviders에 1회 마운트)
- `src/entities/masking/store.ts` — 해제 여부·TTL (`localStorage` persist, 크로스탭 동기화)
- `src/app/providers/MaskingSessionProvider.tsx` — TTL 만료·탭 복귀·로그아웃 처리

**권장 순서**

| 동작 | API | 그 다음 (성공 시) |
|------|-----|-------------------|
| 마스킹 해제 | `grantMaskUnlock` | `maskingGrant` → `queryClient.invalidateQueries({ refetchType: 'active' })` |
| 다시 마스킹 | `revokeMaskUnlock` | `maskingRevoke` → 동일 `invalidateQueries` |
| TTL 만료 | `revokeMaskUnlock` 시도(실패는 catch 허용) | `revoke` → 동일 `invalidateQueries` |

**UX (기획)**: 마스킹 **해제(grant)** 는 SMS·사유 **팝업** 후 진행. **다시 마스킹(revoke)** 은 확인 팝업 없이 헤더 스위치가 즉시 꺼지도록 `switchChecked` 낙관적 OFF — Zustand `enabled`는 `revokeMaskUnlock` 성공 후에만 false.

`refetchType: 'active'`는 **현재 마운트된 화면의 쿼리만** 다시 요청해, 서버가 내려주는 마스킹 상태와 캐시를 일치시킨다. OpenAPI·Gateway HTML 명세에는 이 클라이언트 동작이 없으므로, **업무 API를 새로 설계할 때도** “권한 변경 후 목록/상세를 다시 읽는다”는 전제는 FE에서 위 패턴으로 처리한다.

**마운트 가드 패턴 (회사 상세 / 구성원 수정 팝업)**

회사 상세 페이지·구성원 수정 팝업처럼 마스킹된 필드를 수정 폼에 채워야 하는 화면은, 미인증 사용자가 마스킹 문자열(`010-****-1234` 등)을 그대로 서버로 전송하는 사고를 막아야 한다. 패턴:

1. **마운트 시 인증 팝업 자동 트리거** — 페이지 컴포넌트에서 `useRequireMaskingAuth()`, 팝업 컴포넌트에서 `useRequireMaskingAuth({ enabled: open })` 호출. 미인증/만료면 글로벌 `MaskingAuthHost`가 인증 팝업을 띄운다.
2. **사용자가 인증 팝업을 닫아도 페이지는 유지** — 마스킹된 데이터 그대로 표시(컨텍스트 파악용). 다만 모든 입력 필드·저장 버튼을 `disabled` 처리해 수정 자체를 막는다.
3. **`<fieldset disabled={!maskingEnabled}>`로 폼 감싸기** — 네이티브 HTML 표준으로 내부 input·button을 한 번에 비활성화. 마스킹과 무관한 버튼(목록보기 등)은 fieldset 밖에 둔다.
4. **TTL 만료 시 자동 재트리거 안 함** — `useRequireMaskingAuth`는 마운트(또는 enabled false→true) 시점에만 1회 체크. 사용자가 닫은 팝업을 자동으로 다시 띄우면 작업 흐름을 방해. 재인증은 헤더 마스킹 토글로.
5. **수정 차단 안전망은 서버** — FE 가드가 빠져도 서버가 마스킹 세션 기반 update를 거부. 전역 `MutationCache.onError` 핸들러가 서버 message를 그대로 알림. FE 전용 BIZ_ERROR_CODE 분기는 만들지 않는다.

**정적 명세 참고**: 모노레포 상위 `server-docs/docs-api/biz/security/piiMaskUnlockController.html`

---

## 5. 개발 플로우 — 정본 포인터

UI는 feature 훅 핸들러만 호출하고, 에러·성공은 훅이 소유한다(`useMutation`+alert / try-catch). 패턴 정본: [COMPONENT-GUIDE Rule 1-6](./COMPONENT-GUIDE.md) · [CLAUDE.md §mutation 패턴](../CLAUDE.md) · 구현은 소스. (worked-example 코드 복제는 소스·ARCHITECTURE 중복이라 제거)

- **로그인·회원가입·조직전환·약관 재동의 (상세 시퀀스)**: [ARCHITECTURE.md §8](./ARCHITECTURE.md) 정본. 인증·토큰 메커닉은 [`knowledge/auth.md`](../../.claude/knowledge/auth.md).
- **마이페이지·아이디/비번 찾기**: 소스(`features/mypage`·`features/account`) + 위 패턴.
- **알림 SSE**: [CLAUDE.md §알림 시스템](../CLAUDE.md)·[`knowledge/webadmin.md` §알림](../../.claude/knowledge/webadmin.md) 정본 — `POST /sys/v1/sse/connect`(Thin-event B, body `{}`, `@microsoft/fetch-event-source`), `common-code-changed`는 **0~2s jitter + 5s 디바운스**, `force-logout`의 `CLIENT_SWITCH`는 **SSE noop**(AuthInit storage 처리). 서버 계약 `server-docs/.../sse-event-catalog.md`. 읽음: `updateNotificationRead`(body `{notificationNo}`)·`updateAllNotificationRead`(body `{}`).
- **공통코드**: `useCodeList`(`@repo/common-code`) — 패턴·네이밍 정본 [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md).

**HR 코드(직급·직책) 저장 함정**: `@repo/api/hr-code`의 `getHrCodeList`·`insertInitBulkHrCodeList`(positionList·dutyList 벌크)만 사용. **신규 항목은 `codeId` 생략**(`codeName`만)해 서버가 INSERT — 화면 임시 ID(`hrCodeItemId.ts` `createNewHrCodeId`)를 그대로 보내면 `33003 CODE_NOT_FOUND`(codeId 위변조). 기존 항목만 서버 `codeId` 유지(rename=UPDATE). 저장 후 `@repo/common-code` `refresh()`로 서버 codeId 반영(낙관적 `setCodeType` 금지) + `invalidateQueries`. 정본 `features/company/hrCode/useSaveHrCode.ts`.

---

## 6. 코드 컨벤션

### 6.0 페이지·기능별 일관성 (신규 개발자 참고)

모든 페이지·기능에서 아래 패턴을 통일해서 사용합니다. 새 화면 추가 시에도 동일하게 적용하면 됩니다.

| 항목 | 규칙 | 적용 위치 |
|------|------|----------|
| API URL | `buildApiUrl` 등 HTTP 조립은 **`@repo/api` 패키지 내부**에서 처리. 앱 코드는 `@repo/api/*`의 공개 함수만 사용 | 현재 구조에 `features/**/api`, `entities/**/api` 폴더 없음 |
| HTTP 클라이언트 | `@repo/api` 패키지의 API 함수 직접 import (login, signup, getEventList 등) | `features/*`, `entities/*`, `app/api/setup.ts` |
| API 호출 주체 | UI·widget에서 `getHttpClient()` 직접 호출 금지. **`features/*/use*.ts`·`entities/*/use*.ts` 루트 훅**이 `@repo/api` 함수만 호출 | 모든 `features/**/ui`, `widgets` |
| 에러 메시지 (일반 mutation) | 서버 `message` → `MutationCache.onError` 전역 alert. catch에서 `alert.error(getApiErrorMessage(...))` **금지**(이중 표시) | `shared/config/query-client.ts` |
| mutation 에러 처리 | `useMutation` + wrapper `try/catch`(빈 catch 또는 `return null`). **`@repo/api` 직접 `await` 금지**(전역 핸들러 미동작). 빈 `onError`만 두는 패턴 금지 | `useVerifyBizAuth`, `useUpdateProfile`, `usePhoneChangePopup` 등 |
| 특수 분기 | `meta: { silent: true }` + `parseApiError`/`inviteApiError` 등 로컬 alert | `useLogin`, `useSignup`, `useGetInviteInfo`, `useInviteSignup` |
| 자동완성 검색 | `meta: { silent: true }`, 실패 시 빈 목록(alert 없음) | `useSingleComplete` onSearch 모드 |
| 위임 후보 조회 | 팝업 오픈 시 `useQuery` + `meta: { silent: true }`, DataGrid 라디오 단일 선택으로 노출 | `useDelegatePermissionSearch` |

### 6.1~6.5 작성·에러·XSS (SSOT 포인터)

| 주제 | 정본 |
|------|------|
| arrow fn · `displayName` · Props=`interface` · `forwardRef` | [CLAUDE.md §코드 컨벤션](../CLAUDE.md) · [COMPONENT-GUIDE §1](./COMPONENT-GUIDE.md) |
| `import type` 분리 | ESLint `consistent-type-imports` · [COMPONENT-GUIDE §1](./COMPONENT-GUIDE.md) |
| mutation wrapper · `meta.silent` · `invalidateQueries` · 낙관적 업데이트 금지 | [CLAUDE.md §mutation](../CLAUDE.md) · [knowledge/webadmin.md](../../.claude/knowledge/webadmin.md) · §6.0 표 |
| 타입 위치 · `@repo/api/types` | [ARCHITECTURE.md §3](./ARCHITECTURE.md) |
| XSS · DOMPurify · `TermsContent` | `entities/terms/sanitizeTermsHtml.ts` · `entities/terms/ui/TermsContent` |

---

## 7. 공통 패턴

### 7.0 AuthLayout — 인증 영역 공통 레이아웃

비로그인 영역(회원가입·아이디/비번 찾기·약관 재동의 등)은 `AuthLayout`(`src/widgets/layout/AuthLayout.tsx`)을 공통 사용한다. `AuthHeader`·`Footer` 내장 — 별도 추가 금지. 긴 폼은 `scrollable` prop.

| prop | 기본값 | CSS |
|------|--------|-----|
| `scrollable=false` | (기본) | `w-screen h-screen flex flex-col justify-between items-center overflow-x-hidden` |
| `scrollable=true` | - | `w-screen min-h-screen flex flex-col overflow-x-hidden` |

- 적용 페이지: find-id, find-pw, reset-pw, select-id, terms-reagree, result.$variant, select-client, business-info, sign-up-choice, invite-email, sign-up (11개)

### 7.1 모달 상태를 루트 훅으로 분리하기

여러 모달을 관리할 때 **discriminated union 단일 state**(`useState<ModalState>(null)`) + **루트 훅 분리** 패턴. 한 번에 하나만 열리고 유형별 타입 안전 접근, UI는 표시만·상태는 훅 위임. 정본: `features/event/schedule/list/useScheduleListModals.ts`.

### 7.2 필터·페이지네이션 상태를 루트 훅으로 분리하기

검색 필터 + 페이지네이션이 많아지면 루트 훅으로 추출(초기값은 `DEFAULT_PAGE_SIZE`). 정본: `features/company/group/list/useMemberListFilters.ts`.

구성원 목록은 **서버 DTO 직접 소비**한다 (conventions.md §서버 필드 직소비 — 정본 파일이 규칙을 인코딩):

- **조회**: `entities/company/group/useMemberList.ts` — `getUserList`(`@repo/api/member`, `user/manage/getUserList`) + `placeholderData: keepPreviousData`(v5 API, `: true` 아님) + `enabled: !!params.orgnzNo`. 그리드 행 = `MemberItem` 그대로(`dataItemKey="userNo"`, 변환 매퍼 없음).
- **표시 합성**: `features/company/group/memberList.utils.ts` — 상태 컬럼은 셀 렌더러가 `formatMembershipStatusDisplay(m, statusLabelMap)`(라벨 + `daysUntilExpire` → `가입대기 (D-7)`)를 호출. 행 액션은 `resolveMemberRowActions(m)`(`membershipStatus`·`inviteDate` 기준) — 재초대는 서버 `updateReinviteUser`와 동일하게 **P·E·IC·R·L** 상태에서 노출.

### 7.3 서버 페이지네이션 표준 패턴 (`useListPagination`)

리스트 화면에서 서버 페이지네이션이 필요하면 `useListPagination()` 한 줄로 모든 상태·핸들러를 가져옵니다.

#### 페이지 크기 SelectBox — 공유 상수 SSOT

페이지 크기 드롭다운과 초기값은 반드시 `shared/constants/pagination.ts`의 상수를 사용합니다. 파일별로 하드코딩하면 옵션 목록·초기값이 어긋나는 버그가 생깁니다.

```typescript
import { DEFAULT_PAGE_SIZE, PAGE_SIZE_OPTIONS } from '@/shared/constants/pagination'
import { SelectBox } from '@/shared/components/combobox'

// ✅ 표준 패턴 — 공유 상수 SSOT
const { pageSize, handlePageSizeChange } = useListPagination()  // DEFAULT_PAGE_SIZE(10) 자동 적용

<SelectBox
  items={PAGE_SIZE_OPTIONS}          // 10·15·30·50·100 개씩 보기
  value={pageSize.toString()}        // 항상 매칭 → placeholder 미사용
  onChange={handlePageSizeChange}
  width="w-40"
  size="sm"
/>

// ❌ 금지 — 로컬 배열·상수 직접 정의
const PAGE_SIZE_OPTIONS = [{ value: '30', label: '30개씩 보기' }, ...]  // 금지
const [pageSize, setPageSize] = useState(10)                            // 금지 (DEFAULT_PAGE_SIZE 사용)
```

**특정 도메인에서 기본값을 다르게 써야 할 때** (예: 모달에서 30개 시작):

```typescript
// ✅ 허용 — 도메인 전용 초기값은 로컬 상수로 명시, PAGE_SIZE_OPTIONS는 공유 상수 그대로
const MODAL_DEFAULT_PAGE_SIZE = 30
const [pageSize, setPageSize] = useState(MODAL_DEFAULT_PAGE_SIZE)
// items={PAGE_SIZE_OPTIONS} 는 공유 상수 사용
```

> **참고 구현체**: `entities/event/member/ui/MemberList.tsx`, `features/company/orgnz/OrgnzManageList.tsx`, `features/event/room/ui/room-assignment/ParticipantListColumn.tsx`, `features/event/member/MemberListGrid.tsx`

**배선 규칙**: `useListPagination()` 분해 → 필터 변경 시 `useEffect(resetPage, [filter])` → 쿼리 키에 `pageNum`·`pageSize` 포함. DataGrid는 `skip`·`pageSize`·`totalCount`·`onPageChange={handlePageChange}`(`DataGridPageChangeEvent`). 커스텀 `Pagination`은 `onPageChange={goToPage}`(1-based).

**반환값 요약:**

| 값 | 설명 |
|----|------|
| `pageNum` | 현재 페이지 (1-based) — API 요청에 그대로 전달 |
| `pageSize` | 페이지당 아이템 수 |
| `skip` | `(pageNum-1)*pageSize` 파생값 — DataGrid `skip` prop에 전달 |
| `handlePageChange` | DataGrid `onPageChange` 핸들러 (`DataGridPageChangeEvent`) |
| `handlePageSizeChange` | 페이지 사이즈 변경 핸들러 (자동으로 1페이지로 리셋) |
| `resetPage` | 필터 변경 시 1페이지 초기화 |
| `goToPage(page)` | 커스텀 `Pagination` 컴포넌트의 `onPageChange`에 전달 |

**주의:** 이 훅은 **서버 페이지네이션 전용**입니다. `pageNum`이 API에 전달되어 서버에서 슬라이싱합니다. DataGrid의 `pageable` 옵션만 사용하는 클라이언트 사이드 페이지네이션에는 사용하지 않습니다.

**두 훅의 차이:**

| 훅 | 상태 소유 | 사용 위치 |
|----|-----------|-----------|
| `useListPagination` | 내부 `pageNum`·`pageSize` 관리 | 리스트 페이지 전용 — 독립 페이지네이션 상태가 필요할 때 |
| `useGridPageProps` | 외부 params setState를 전달받아 파생값만 계산 | 검색 params 객체(`pageNum`·`pageSize` 내장)와 DataGrid를 연결할 때 |

### 7.3.1 모달 + 서버 목록 + DataGrid 패턴 (`useGridPageProps`)

팝업/모달에서 검색 params 상태(`{ pageNum, pageSize, ...필터 }`)와 DataGrid 서버 페이지네이션을 연결할 때는 `useGridPageProps`를 사용합니다.

**사용 규칙:**

1. **`totalCount` 필수 전달** — 미전달 시 DataGrid가 `data.length` 기준으로만 페이지바를 계산해 서버 전체 건수와 어긋납니다.
2. **API·DataGrid `pageSize` 동일 값 유지** — API 요청 `pageSize`와 DataGrid `pageSize` prop은 항상 같은 상수를 씁니다.
3. **검색 시 `pageNum: 1` 리셋** — 검색 조건 변경 후 재조회 시 `pageNum: 1`로 초기화해야 서버와 그리드가 1페이지부터 동기화됩니다 (`selectEventPopupListBase()` 등 초기화 헬퍼 활용).
4. **검색 버튼 정책** — 조건 변경만으로는 즉시 재조회하지 않습니다. 「검색」 버튼 클릭 시에만 API를 재호출해 불필요한 요청을 줄입니다.

**배선 규칙** (정본 `features/event/SelectEvent.tsx`): `params` 상태(`{ pageNum, pageSize, ...필터 }`)를 `useGridPageProps(params, setParams)`에 넘겨 `gridSkip`·`onGridPageChange` 파생 → DataGrid `skip`·`onPageChange`. DataGrid `pageSize`·`totalCount`는 API와 동일 상수·서버 전체 건수. 검색은 `buildSelectEventPopupSearchRequest(...)`로 `pageNum: 1` 리셋 포함.

**`useGridPageProps` 반환값:**

| 값 | 설명 |
|----|------|
| `gridSkip` | `(pageNum-1)*pageSize` 파생값 — DataGrid `skip` prop에 전달 |
| `onGridPageChange` | DataGrid `onPageChange` 핸들러 — 내부에서 `pageNum`을 갱신 |

**참고 구현체:** `features/event/SelectEvent.tsx`, `routes/_authenticated/company/group/detail.tsx`

### 7.3.2 서버 목록 재조회 시 DataGrid 로딩 (`keepPreviousData` + `isFetching`)

페이지·필터·검색 시 **쿼리 키가 바뀌면** React Query는 기본적으로 해당 키의 데이터가 도착하기 전까지 `data`가 잠시 비어 있을 수 있다. 서버 페이지네이션과 `totalCount`를 쓰는 `DataGrid`에서는 그 순간 **페이지네이션 블록이 사라지거나** 레이아웃이 흔들릴 수 있으므로, 목록 조회 `useQuery`에 아래 두 가지를 **세트로** 맞추는 것을 표준으로 한다.

1. **`placeholderData: keepPreviousData`** — 이전 응답을 자리 표시로 유지해 `totalCount`·행 데이터 공백 구간을 없앤다. (`entities/company/group/useMemberList.ts` 등과 동일 패턴)
2. **그리드 위 로딩은 `DataGrid`의 `isLoading`에 `useQuery`의 `isFetching`을 넘긴다.** — `isLoading`(최초 펜딩·데이터 없음에 가깝게 쓰이는 값)만 쓰면 **페이지만 바꾸는 재조회**에서는 오버레이가 뜨지 않는 경우가 많다. 재조회·백그라운드 갱신까지 덮으려면 **`isFetching`** 이 맞다. (행사 참가자: `features/event/member/MemberListGrid.tsx` 참고)

**초기 진입(한 번도 결과가 없을 때)** 은 화면마다 전체 영역 스피너 vs 빈 그리드+오버레이로 나뉠 수 있다. 다만 **이미 한 번 조회된 뒤의 페이지 이동**은 전자들과 동일하게 **`isFetching` + 그리드 오버레이**로 통일한다.

**요약:**

| 목적 | 권장 |
|------|------|
| 키 변경 시 레이아웃·페이지네이션 안정 | `placeholderData: keepPreviousData` |
| 그리드 위 반투명 로딩(재조회 중) | DataGrid에 `isLoading={isFetching}` |

### 7.4 queryKey 위치와 도메인 무효화 SSOT

> 키는 entities 조회 훅 파일에 인라인 export, 여러 키 무효화는 도메인 `queryKeys.ts` 의 `invalidate*` 헬퍼로 묶는다. 헬퍼 표·특수 패턴은 [`.claude/knowledge/webadmin.md` §queryKey 위치와 도메인 무효화](../../.claude/knowledge/webadmin.md) 참조.

### 7.5 공통 모달 컴포넌트 패턴 (title만 다른 경우)

title 하나만 다른 거의 동일한 모달은 공통 컴포넌트(`NoticeModal`)를 만들고 얇은 래퍼(`AdminNoticeModal` → `<NoticeModal {...props} title="운영자 공지" />`)로 분기. 정본: `popup/NoticeModal.tsx`·`popup/AdminNoticeModal.tsx`.

### 7.6 전화번호 unformat — `formatPhone.unformat()`

전화번호 입력값에서 숫자 외 문자(`-`, 공백 등)를 제거할 때는 **반드시** `formatPhone.unformat()`을 사용한다. `.replace(/\D/g, '')` 직접 사용 금지.

```typescript
import { formatPhone } from '@/shared/lib/format'

// ✅ 올바른 방법
const rawPhone = formatPhone.unformat(formData.repTelNo)   // "010-1234-5678" → "01012345678"

// ❌ 금지 — 정규식 직접 사용
const rawPhone = formData.repTelNo.replace(/\D/g, '')
```

**근거**: `formatPhone.unformat()`은 `shared/lib/format.ts`에서 관리되므로 변환 로직이 한 곳에 모인다. 정규식을 파일마다 직접 작성하면 관리 포인트가 분산된다.

### 7.7 파일 다운로드 — `downloadBlob()` · `useExcelDownload()`

Blob 응답을 파일로 다운로드할 때는 `shared/lib/downloadBlob.ts`의 `downloadBlob()` 유틸을 사용한다. `URL.createObjectURL` + `createElement('a')` 패턴을 직접 작성하지 않는다.

```typescript
import { downloadBlob } from '@/shared/lib/downloadBlob'

const blob = await mutateAsync(params)
downloadBlob(blob, '파일명.xlsx')        // ✅
// ❌ 금지 — URL.createObjectURL + createElement('a') + appendChild/click/revoke 인라인 직접 작성
```

**파일 위치**: `webAdmin/src/shared/lib/downloadBlob.ts`

**mutation → Blob → 파일 저장** 반복은 `shared/hooks/useExcelDownload.ts`의 `useExcelDownload()`로 작성 — `mutationFn`·`buildFilename`·선택 `successMessage`를 받아 `useMutation` 래핑. vars가 있으면 제네릭(`useExcelDownload<string>({ mutationFn: (redisKey) => ... })`). 사용/변수 예시 정본: [CLAUDE.md §공통 유틸 규칙](../CLAUDE.md).

**금지**: features 코드에서 `downloadBlob` 직접 호출(`onSuccess` 인라인·`async` 콜백 모두) — 예외 없이 `useExcelDownload`로 교체. `options.onError` 주입 금지(타입에서 제외) — 에러는 전역 `MutationCache.onError` 위임.

### 7.8 확인·완료 다이얼로그 패턴 (`useConfirmDialog` / `useSuccessDialog`)

`useEffect + alert + ref 캡처 + cancelled 가드` 조합이 필요한 다이얼로그는 **두 공통 훅**으로 처리한다. `open` prop이 `true`로 바뀌는 순간 자동으로 다이얼로그를 열고 결과를 처리하는 패턴이다.

**파일 위치**: `webAdmin/src/shared/hooks/useConfirmDialog.ts` · `useSuccessDialog.ts`

#### `useConfirmDialog` — 예/아니요 확인

```typescript
import { useConfirmDialog } from '@/shared/hooks/useConfirmDialog'

// 훅 내부에서 open === true 감지 → alert.confirm → onConfirm 실행
useConfirmDialog({
  open,               // true 가 되는 순간 다이얼로그 표시
  onOpenChange,       // 닫힘 시 false 전달
  onConfirm,          // 확인(예) 클릭 시 실행할 비동기 함수
  title: '배정을 취소하시겠습니까?',
  description: '선택 인원 중 임시배정·배정완료 상태만 취소됩니다.',
  confirmText: '예',       // 기본 '예'
  cancelText: '아니요',    // 기본 '아니요'
  isPending: mutation.isPending,  // true 면 다이얼로그 열지 않음 (진행 중 중복 방지)
  closeAfterConfirm: true,        // onConfirm 완료 후 닫힘 (기본 false: 확인 즉시 닫힘)
})
```

- **`closeAfterConfirm: false` (기본)**: 확인 즉시 `onOpenChange(false)` → `onConfirm()`. 빠른 피드백용.
- **`closeAfterConfirm: true`**: `onConfirm()`이 완료된 뒤 닫힘 — 비동기 작업이 완료될 때까지 열린 채 대기. 취소 등 결과를 보고 닫아야 할 때.

#### `useSuccessDialog` — 완료 안내

`useSuccessDialog({ open, onOpenChange, message, title?, variant: 'success'|'info' })`. `variant` 기본 `'success'`.

#### 실제 사용 패턴 (room 서브도메인)

객실 배정 다이얼로그는 **"모달 파일 = 훅만 호출"** 패턴 — UI 없이 props를 훅에 그대로 전달(`{ ...props, title, closeAfterConfirm: true }`). 정본: `features/event/room/cancel-assign/useCancelRoomAssignmentConfirmDialog.ts` · `auto-assign/useAutoRoomAssignmentCompleteDialog.ts`.

**언제 사용하나**: `open` state를 외부(컨테이너/페이지)에서 관리하고 `open === true` 진입 시 `alert.confirm`/`alert.success`/`alert.info`를 즉시 띄워야 할 때. 직접 JSX 팝업(`Dialog`·`Popup`)과 **혼용 금지**.

---

## 8. 자주 묻는 질문

### Q0: env 파일을 어떻게 관리하나요?

**A**: `.env.dev`·`.env.prod`는 `.gitignore`(미커밋). 로컬은 저장소 `.env`(기본 개발값)를 복사해 생성, CI/CD는 AWS Parameter Store + GitLab Variables 주입. 변수: `VITE_API_BASE_URL`·`VITE_APP_PLATFORM`·`VITE_GOOGLE_MAPS_API_KEY`(주소 검색·행사 위치 공용). 정본: [SETUP-GUIDE.md](./SETUP-GUIDE.md).

### Q1: 새로운 API를 추가하려면 어떻게 해야 하나요?

**A**: 다음 순서를 따르세요:

1. **API 스펙 확인** — **OpenAPI DTO·필드명 우선** (`pnpm openapi` → `scripts/output/.cache-openapi.json`의 `components.schemas`). URL·권한·에러코드·업무 설명은 `server-docs/docs-api/index.html` · `biz/*/Controller.html` 병행
2. **@repo/api 모듈 확인**:
   - `@repo/api/auth`, `@repo/api/mypage`, `@repo/api/notification` 등 기존 모듈 확인
   - 신규 도메인은 `@repo/api/src/modules/`에 모듈 추가 후 사용

**중요**: OpenAPI·server-docs HTML **둘 다 없는** 엔드포인트는 사용하지 않습니다. HTML만 있고 OpenAPI와 필드가 어긋나면 **OpenAPI + `@repo/api`를 정본**으로 따릅니다 (FE 코드 수정 사유 아님).

- **“구현이 계약과 1:1이냐”** — HTTP·필드·`clientType: web` 등 **wire 계약**은 OpenAPI ↔ `@repo/api` ↔ 호출 payload. 브라우저·탭·`storage`·UI만의 동작은 [ARCHITECTURE.md](./ARCHITECTURE.md)·`.claude/knowledge/auth.md`·본 가이드 Q&A를 본다.
3. **React Hook 작성** (flat 구조, `api/` 폴더 없음): `features/<domain>/useCreate*.ts` — `@repo/api/*` 직접 import + `useMutation` + try/catch handler(성공만 `alert.success`, 에러는 전역 `MutationCache.onError`). 표준 mutation 패턴 정본: [CLAUDE.md §mutation 패턴](../CLAUDE.md) · §3.4.

### Q2: entities에서 features를 사용하고 싶은데요?

**A**: 안 됩니다! entities는 하위 레이어이므로 features를 import할 수 없습니다.

**해결 방법**:
- features에서 entities를 import하여 사용
- 또는 데이터를 props로 전달

### Q3: shared에 비즈니스 로직을 넣어도 되나요?

**A**: 안 됩니다! shared는 순수하고 재사용 가능한 코드만 포함해야 합니다.

**예시**:
```typescript
// ✅ Good: shared는 도메인 무관 (AlertProvider, ErrorBoundary 등). 권한/인증은 app/router/guards·entities/auth 사용
// ✅ Good: 여러 feature에서 동시에 참조해야 하는 Zustand 스토어는 shared/stores에 위치 가능
//   예) accountRecoveryStore: features/auth와 features/account 둘 다 사용 → shared/stores/accountRecoveryStore.ts
//   ※ commonCodeStore 는 webAdmin/appUser 가 함께 쓰는 횡단 관심사이므로 `@repo/common-code` 패키지로 추출됨
// ❌ Bad: 도메인 지식 포함
export const CompanyCard = ({ company }: Props) => {
  // Company 도메인 지식 필요 → entities/company/ui로 이동
  return <Card>{company.name}</Card>
}
```

### Q4: UI 컴포넌트를 어디에 넣어야 하나요?

**A**:
- **기본 UI 컴포넌트** (버튼, 입력 등) → `shared/ui` 소스 파일 — 예: `@/shared/ui/button` (**배럴 없음**)
- **데이터만 표시하는 컴포넌트** → `entities/*/ui`
- **비즈니스 로직이 있는 컴포넌트** → `features/*/ui`
- **복합 컴포넌트** (레이아웃 등) → `widgets`

**툴팁** (`@/shared/ui/tooltip` — `Tooltip`, `TooltipContent`, `TooltipTrigger`): 앱 루트는 `TooltipProvider`로 감싸져 있음(§2.2). `TooltipContent` 기본 스타일의 내부 여백은 **`p-4`**(상하좌우 동일). 개별 화면에서 덮어쓸 때는 `className`으로 `!p-*` 등을 전달.

### Q5: 비밀번호는 어떻게 전송하나요?

**A**: HTTPS를 통해 평문으로 전송합니다. 클라이언트 RSA 암호화는 사용하지 않습니다.

```typescript
import { login } from '@repo/api/auth'

// 비밀번호 평문 전송 — HTTPS가 전송 보안을 담당
await login({
  email: data.email,
  password: data.password,
})
```

### Q6: 에러 메시지는 어떻게 가져오나요?

**A**: `getApiErrorMessage()` 유틸리티 함수를 사용합니다. (권장)

```typescript
import { getApiErrorMessage } from '@repo/api'
import { useAlert } from '@/shared/hooks/useAlert'

const { alert } = useAlert()

try {
  await someApiCall()
} catch (error: unknown) {
  // 서버 message 그대로 · FE 폴백 없음 (빈 message 면 표시하지 않음)
  const message = getApiErrorMessage(error, '')
  if (message) await alert.error(message)
}
```

**에러 코드도 필요한 경우**:
```typescript
import { parseApiError } from '@repo/api'

try {
  await someApiCall()
} catch (error: unknown) {
  const { code, message } = parseApiError(error, '') // FE 폴백 없음 — 서버 message 만
  
  // 에러 코드에 따른 분기 처리
  if (code === 31001) {
    // 특정 에러 처리
  }
  
  if (message) await alert.error(message)
}
```

**참고**: 
- `getApiErrorMessage()`: 에러 메시지만 필요한 경우 **(기본 패턴, 대부분 여기 사용)**
- `parseApiError()`: 에러 코드(code)와 메시지가 모두 필요한 경우 — **에러 코드로 UI 분기가 필요한 케이스에만 허용** (예: `useFindId`에서 특정 에러코드 시 UI 콜백 호출). 그 외에는 `getApiErrorMessage` 사용.
- **초대 플로우(`INVITE_*`)**: 게스트·회사선택 분기 SSOT는 `features/auth/inviteApiError.ts`. `31804 INVITE_ALREADY_REGISTERED`만 로그인(`/`) 유도, 나머지는 서버 `message` alert. 회사 선택 accept/reject는 stale 초대(`31801`·`31802`·`31805`·`31806`) 시 pending 목록 제거. 상세: [ARCHITECTURE.md §13](./ARCHITECTURE.md).
- `useAlert`: API 에러, 중요한 알림에 사용 (모달 다이얼로그). 확인/알림은 useAlert만 사용 (AlertProvider가 모달 렌더링).

### Q7: 인증 토큰은 어떻게 관리하나요?

**A**: `@repo/api` getHttpClient()와 인증 스토어가 함께 관리합니다.

- **accessToken**: **localStorage + 메모리 동기** (`auth-access-token`, `_memoryAT`, Zustand `accessToken`, `shared/lib/auth/storage`). 인터셉터가 `getAccessToken()`으로 읽어 `Authorization` 헤더에 자동 추가. 디스크에 유효 AT가 있으면 F5·새 탭에서도 곧바로 사용; 없거나 만료면 401 → refresh → setTokens
- **refreshToken**: Zustand 스토어(`auth-storage`)에 persist → **localStorage** (`authPersistWebStorage`). **`getRefreshToken`은 `pickRefreshTokenForApi`**(동일 계정이면 디스크 우선, **디스크·메모리 user id 불일치면 메모리 RT**). `AuthInit` `storage`로 다 탭 스토어 동기화
- **리프레시 성공 시 스토어 반영**: `setupApi`에 전달한 `setTokens` 콜백으로 스토어에 새 토큰 반영 (`app/api/setup.ts`). **`wrapTokenRefreshExecution`**·**`checkAndMarkAuthErrorUi`** 동일 파일
- **만료 처리**: 401 발생 시 리프레시 시도 → 성공 시 요청 재시도, 실패 시 서버 메시지 alert 후 로그인 페이지로 리다이렉트
- **라우트 가드(동기 인증 체크)**: beforeLoad 등에서 인증 여부가 필요하면 `app/router/guards`의 **getAuthStateSync()**만 사용. 저장소 직접 파싱 금지. 상세는 본 문서 [4.5 인증 플로우 및 가드](#45-인증-플로우-및-가드) 참고
- **실서버 연동**: `POST /web/v1/session/refresh` (RT Rotation 정책) — `{ type: 'LOGIN_COMPLETE', accessToken, refreshToken, expiresInSeconds: 7200, issuedAt }` 응답 형식
- **아이디 기억하기**: 이메일만 localStorage에 저장/복원 (`getSavedEmail`/`setSavedEmail`). JWT는 저장하지 않음
- **보안**: Access·Refresh( persist ) 모두 **localStorage** 기반(httpOnly 미사용 전제). **httpOnly Cookie는 사용하지 않기로 함**. CSP+HTTPS로 XSS 완화
- **API 계약 대조** — 필드·DTO는 **OpenAPI → `@repo/api` → webAdmin**. server-docs HTML은 보조(에러코드·권한·업무 설명). 브라우저·탭 전용은 위·[ARCHITECTURE.md](./ARCHITECTURE.md)·`.claude/knowledge`를 본다.
- **로그아웃** — `useLogout`의 `useMutation`은 `mutationFn: () => logout()`처럼 **`logout()`이 끝날 때까지** 기다려야 함. [§4.3](#43-http-클라이언트-및-표준-헬퍼-repoapi) 참고.

### Q8-0: SPA에서 뒤로가기 처리를 어떻게 하나요?

**A**: `window.history.length > 1` 대신 **`router.history.canGoBack()`** 을 사용한다.

SPA에서는 앱 최초 진입만으로도 history 스택이 누적되어 `window.history.length > 1`이 외부 직접 접근(에러 페이지 URL 직접 진입 등)에서도 항상 `true`가 된다. TanStack Router가 추적한 실제 라우터 히스토리 기준으로 판단해야 한다.

```typescript
import { useRouter } from '@tanstack/react-router'

const router = useRouter()

// ✅ 올바른 방법
if (router.history.canGoBack()) {
  router.history.back()
} else {
  navigate({ to: '/event/list' })
}

// ❌ 금지 — SPA에서 항상 true가 되어 의도와 다른 곳으로 이동될 수 있음
if (window.history.length > 1) {
  router.history.back()
}
```

**적용 위치**: `routes/error/403.tsx`, `routes/_authenticated/company/group/detail.tsx` 등 "뒤로가기 또는 특정 페이지"로 이동하는 라우트 컴포넌트.

### Q8: 새로운 페이지를 추가하려면?

**A**: TanStack Router 파일 기반 라우팅 — `src/routes/` 트리에 `.tsx`를 두면 경로 자동 매핑. `createFileRoute('<path>')({ component })`로 export. 실제 패턴 정본: `src/routes/_authenticated/event/list.tsx`.

---

## 📝 요약

### 핵심 포인트

`buildApiUrl()`로 URL 자동 생성 · FSD(`entities`=Read/GET, `features`=Write) · 에러는 `getApiErrorMessage()`(루트 훅 내부, UI 직접 호출 금지) · 비밀번호 HTTPS 평문(RSA 미사용) · 인증 토큰은 §Q7(AT=`auth-access-token` localStorage+`_memoryAT`, RT·user=`auth-storage` persist, 401 자동 refresh). API 함수는 `@repo/api/*` 서브패스 직접 import(`getHttpClient` 직접 호출 금지).

### 개발 체크리스트

- [ ] API 함수는 `@repo/api/*` 모듈에서 직접 import (`api/`·`model/` 서브폴더 생성 금지, flat 구조)
- [ ] 타입은 `import type`으로, 값은 `import`로 구분
- [ ] 컴포넌트는 Arrow Function으로 작성
- [ ] 모든 export 컴포넌트에 `displayName` 명시
- [ ] API 호출·`try/catch`·`getApiErrorMessage`·`alert` 는 **훅**에서 처리 (UI 금지)
- [ ] UI는 훅이 반환하는 핸들러 함수만 호출
- [ ] `features/*`, `entities/*`에서 `index.ts` barrel 파일 금지 (직접 경로 import)
- [ ] `shared/*`에도 배럴 없음 — `@/shared/ui/...`, `@/shared/components/...`, `@/shared/hooks/useAlert` 등 구체 경로만 사용
- [ ] FSD 레이어 규칙 준수 (app → widgets → features → entities → shared)
- [ ] flat 구조 준수: `features/auth/login/useLogin.ts` (model/ 서브폴더 없음; sub-feature 분리 도메인은 서브폴더 내 flat)

### @repo/api·@repo/design-token 연동

webAdmin은 `@repo/api`와 `@repo/design-token`에서 다음을 사용합니다:

| 용도 | import 경로 | 비고 |
|------|-------------|------|
| API 함수 | `@repo/api/auth`, `@repo/api/mypage` 등 | features/entities에서 직접 import |
| HTTP 헬퍼 | `apiPost` · `apiPostSys` · `apiPostBlob` · `apiPostFormData` from `@repo/api` 내부 | 모든 API 함수가 사용 (직접 호출 불필요) |
| API 에러 코드/메시지 | `@repo/api` (AUTH_ERROR_CODES, getApiErrorMessage, parseApiError) | 직접 import |
| API URL 빌더 | `@/shared/config/api`의 `buildApiUrl` | clientType: 'web' 래핑 |
| API·공용 타입 | `@repo/api/types` (ServerResponse, ApiError 등) | `import type` |
| 디자인 토큰 | `@repo/design-token` | Tailwind preset, CSS 변수 |
| Tailwind | `tailwind.config.js`의 `presets: [designTokenPreset]` + `theme.extend` | [DESIGN-TOKEN-GUIDE](./DESIGN-TOKEN-GUIDE.md)·정본 `fe/webAdmin/tailwind.config.js` |

자세한 내용은 [아키텍처 문서](./ARCHITECTURE.md), [`@repo/api` package.json exports](../../packages/api/package.json)를 참고한다. HTTP 계약은 배포 API·서버 문서와 맞추고, `packages/api/src/modules/`와 대조한다.

