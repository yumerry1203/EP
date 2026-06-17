# webAdmin (관리자 웹)

> React 19 + Vite + TanStack Router/Query/Table + Tailwind + Zustand + Radix UI

## 자동 로드 (always-on)

@./docs/README.md

> 대용량 가이드(`ARCHITECTURE`·`COMMON-CODE-GUIDE` 등)는 **매 턴 자동로드하지 않는다** — per-turn 토큰 절약. 작성 시점 핵심 규칙(도메인 네스팅·인증·mutation·공통코드)은 이 파일에 인라인돼 있고, 예시·플로우·깊은 레퍼런스는 「탐색 인덱스」로 작업에 맞는 문서만 Read 한다. (4계층 소유권 맵: [`/compound`](../.claude/commands/compound.md) §2)

## 탐색 인덱스 (작업 → 읽을 문서/knowledge)

| 작업 | 읽을 것 |
|------|---------|
| web+app 공통 컨벤션 (조회훅 `useGet*`·유틸 `*.utils.ts`·폼 mode·staleTime·mutation 에러모델·**서버 필드 직소비**(VM/passthrough 리네임 금지) 교차) | `.claude/knowledge/conventions.md` |
| FSD·도메인 네스팅·파일 배치·도메인 플로우 | `docs/ARCHITECTURE.md` · `.claude/knowledge/webadmin.md` |
| 인증·토큰·다탭·refresh (구현 WHY) | `.claude/knowledge/auth.md` (+ 아래 §인증/토큰 아키텍처) |
| `@repo/api` 헬퍼·필드명·에러코드·URL | `.claude/knowledge/api.md` |
| 공통코드 사용·guest 정적 코드 (good/bad 예시) | `docs/COMMON-CODE-GUIDE.md` |
| 컴포넌트·DataGrid·Tailwind | `docs/COMPONENT-GUIDE.md` |
| 폼 검증 (Zod + RHF)·`<form>` Enter 제출 | `docs/FORM_VALIDATION_GUIDE.md` |
| 디자인 토큰 | `docs/DESIGN-TOKEN-GUIDE.md` · `.claude/knowledge/design-tokens.md` |
| 테스트 (Jest·Playwright) | `docs/TESTING-GUIDE.md` · 파일별 검증 포인트 맵 `.claude/knowledge/webadmin-tests.md` |
| 로컬 셋업 | `docs/SETUP-GUIDE.md` |
| 모노레포·Metro/Vite·의존성 보안 | `.claude/knowledge/monorepo.md` |
| 전반 개발 규약 (API·에러·인증 패턴) | `docs/FRONTEND-DEVELOPMENT-GUIDE.md` |

## 앱 마운트·RouterProvider

**정본**: `src/main.tsx` · `src/app/providers/index.tsx` · `routes/__root.tsx` — 상세 [FRONTEND-DEVELOPMENT-GUIDE.md §2.2](./docs/FRONTEND-DEVELOPMENT-GUIDE.md)

```
<AppProviders>              ← providers/index.tsx (ErrorBoundary → Query → Auth → … → Tooltip)
  <RouterProvider router>   ← main.tsx 가 AppProviders 의 children 으로 전달 (라우트·라우터 컨텍스트)
    … route tree …
      RootComponent (__root.tsx)
        <SystemErrorPage /> ← 5xx · NETWORK_ERROR 풀스크린 오버레이
  <MaskingAuthHost />       ← RouterProvider 와 형제 (AppProviders 내부)
  <AlertProvider />
</AppProviders>
```

- **`RouterProvider` 위치**: `main.tsx`에서만 마운트. **`AppProviders` 안·`children` 슬롯** — `AppProviders` 밖(루트 형제)에 두지 않는다.
- **`SystemErrorPage` 위치**: `routes/__root.tsx`의 `RootComponent` (**`RouterProvider` 안**). `ErrorPageShell`이 TanStack `<Link>`를 쓰므로 라우터 컨텍스트 밖(예: `AppProviders`에서 `RouterProvider`와 형제로 두기)에 마운트하면 크래시한다. 문서의 「`RouterProvider` 밖 금지」는 **`SystemErrorPage`를 라우트 트리 밖에 두지 말라**는 뜻이지, `AppProviders` 밖을 뜻하지 않는다.

## 검증 (작업 완료 정의)

```bash
pnpm -F webAdmin lint && pnpm -F webAdmin type-check
```

(`type-check`는 `tsc -b` — `tsconfig.app.json` · `tsconfig.node.json` · `tsconfig.jest.json` 만 project references에 포함. **E2E(`e2e/**/*.ts`) 타입 검사**는 `pnpm -F webAdmin type-check:e2e`로 별도 실행. 변경 범위 회귀: `pnpm -F webAdmin test:run -- --testPathPatterns="inviteApiError|transportFormSchema"` · API E2E `pnpm -F webAdmin e2e -- e2e/api-endpoints.spec.ts e2e/api-field-consistency.spec.ts` — [TESTING-GUIDE §7.3.1](./docs/TESTING-GUIDE.md). `shared` 아래는 배럴(`index.ts` 재export) 없이 `@/shared/ui/button` 등 **구체 파일**만 import. 루트 `tsconfig`만 `tsc --noEmit`으로 돌리면 앱 `tsconfig.app` 시트 누락이 있을 수 있음.)

- PostToolUse hook 이 Edit/Write 직후 해당 파일 `eslint --fix` 자동 실행
- 실패하면 Claude 가 에러를 받고 재시도 — 우회 시도 금지
- `eslint-disable` 신규 추가 금지. 추가가 필요하면 사용자에게 이유 설명 후 승인 요청 (자동 생성 `src/routeTree.gen.ts` 상단의 disable 은 TanStack Router 산출물 — 규칙 예외)

## 코드 컨벤션 (작성 시 — good/bad 예시는 `docs/COMPONENT-GUIDE.md`·`docs/ARCHITECTURE.md`)

- **화살표 함수 전용**(`function` 금지). 컴포넌트는 **`displayName` 필수**, **Props 는 `interface`**
- **`shared/ui` 인터랙티브 컴포넌트(Button·Input 등)는 `forwardRef`** (display-only 는 선택)
- **에러·성공 처리는 feature 훅** — UI 에서 try/catch·`alert.error(getApiErrorMessage(...))` 직접 호출 금지(전역 `MutationCache.onError` 위임, 아래 §mutation 패턴)
- **사용자 노출 문구는 `MSG`** (`src/shared/messages/ko.ts`) — 직접 한글 리터럴 작성 금지(서버 message 패스through 제외). 반복 버튼 라벨·폼 미저장 종료 확인은 `MSG.common.*`, 도메인 문구는 `MSG.<domain>.*`. 상세: [`.claude/knowledge/conventions.md`](../.claude/knowledge/conventions.md) §문구 카탈로그
- **Fast Refresh**: 컴포넌트 + 비컴포넌트(타입·상수·셀 렌더러) 같은 파일 export 금지 → `*Columns.tsx` 분리 ([ARCHITECTURE §11](./docs/ARCHITECTURE.md))
- **`any`·`as any` 금지** · **`console.log` 금지**(DEV 가드 예외) · import 는 `@/` alias

## 주석 처리된 UI 블록 (퍼블 → 개발 워크플로 placeholder)

webAdmin 은 **퍼블리싱(UI/마크업) → 개발(기능 연결)** 순서로 작업한다. 퍼블 단계에서 작성한 UI 중 핸들러·노출 조건이 미확정인 요소는 `{/* ... */}` JSX 주석으로 보존된다.

- **임의 삭제 금지** — 리뷰에서 dead code 로 보이더라도 후속 개발 단계에서 wiring 될 placeholder 다 (예: `AddOptionScheduleModal` 의 "일정 취소" 버튼·"이동 유형 안내" 문구).
- 정말 폐기하는 경우에만 PR 설명에 "퍼블 placeholder 폐기 (기능 X 결정)" 명시 후 제거.
- 단, **`features/`·`entities/` 비즈 로직 파일** (훅·유틸·테스트) 의 주석 처리 코드는 일반 dead code 정책 적용 — 발견 시 정리.

## 도메인 네스팅 (위반 시 즉시 reject)

**FSD 레이어 철학 유지 + features/ 내부 도메인 네스팅**

```
features/
├── event/                    # 행사관리 도메인 루트
│   ├── SelectEvent.tsx       # 도메인 루트 컴포넌트
│   ├── event-list/
│   ├── schedule/
│   ├── member/
│   ├── room/
│   └── transport/
└── company/                  # 운영관리 도메인 루트
    ├── company-list/
    ├── group/
    ├── orgnz/
    └── hrCode/
```

**import 규칙 (ESLint 강제)**

| 패턴 | 허용 |
|------|------|
| 자식 → 부모 루트 (`schedule/ui/...` → `features/event/SelectEvent`) | ✅ |
| features → entities 크로스 도메인 **조회 훅·타입** (`features/event/transport` → `entities/company/orgnz/useOrgnzList`) | ✅ |
| features → entities 크로스 도메인 **store mutation** (`features/event` → `entities/auth/store.setAuth`) | ❌ |
| 형제 서브도메인 (`event/schedule` → `event/member`) | ❌ |
| 크로스 도메인 features (`features/event` → `features/company`) | ❌ |
| 부모 → 자식 (`features/event` → `features/event/schedule`) | ❌ |

**import 예시**

```typescript
// 도메인 루트
import { SelectEvent } from '@/features/event/SelectEvent'
// 서브도메인
import { useUpdateGroup } from '@/features/company/group/useUpdateGroup'
// 서브도메인 내부에서 부모 참조 (schedule/ui/ 기준 2 levels up)
import { SelectEvent } from '../../SelectEvent'
```

## Sub-feature + Implicit Shared (큰 도메인 내부 구조)

> **정본**: `webAdmin/docs/ARCHITECTURE.md` §2.B · `webAdmin/src/features/**`

15+ 파일 도메인은 use-case sub-feature 폴더로 분리. flat 도메인은 root 평탄 유지.

**구조**:
```
features/<domain>/<sub-domain>/
├── queryKeys.ts                ← factory + useInvalidate<Domain>
├── types.ts, utils.ts          ← root file = implicit shared
├── <Master>.tsx                ← master at root (assembly: sub-feature 자유 import)
├── <CrossSubFeatureUI>.tsx     ← cross-sub-feature 컴포넌트 at root
├── *.test.ts                   ← co-location
├── _mock/
├── _shared/<cluster>/          ← 진짜 cross 공유 "구현물" (root 비대 시 — §2.B 룰 6)
└── <use-case-a>/, <use-case-b>/  ← sub-feature (격리)
    ├── use*.ts·*.test.ts
    └── ui/<Page>.tsx + popup/<Modal>.tsx
```

**룰**:
- sub-feature 간 형제 직접 import ❌ (ESLint 강제)
- sub-domain root file = implicit shared (모든 sub-feature 가 import 가능)
- Master / cross-sub-feature 컴포넌트는 sub-domain root (assembly point)
- **승격 전 질문**: root/`_shared` 승격은 **sub-feature 간 직접 import 가 필요할 때만**(진짜 cross). assembly 가 조립하는 모달·훅은 각 sub-feature 소유 (가짜 cross 승격 금지)
- **root 파일(테스트 제외) > 12 = 분해 트리거**: root 허용은 계약(types·constants·queryKeys·utils)+assembly+cross UI 만. 공유 **구현물**(UI·훅 묶음)은 `_shared/<cluster>/` 로 (예: `event/schedule/_shared/{dual-panel,form-fields,option-view}`). `_shared` → sub-feature 역방향 import ❌ (ESLint `SHARED_CLUSTER_REVERSE_BAN`)
- queryKey factory: `<camelCaseDomain>Keys`
- 테스트 co-location (`__tests__/` 폴더 금지)

**Cross-domain 자원**: 읽기 UI/유틸은 `entities/<domain>/` 로 (FSD 정방향, props injection 폐기). **mutation 포함 + 2개 이상 도메인 횡단 구현물은 `features/process/<name>/`** — process → 도메인 features import ❌(entities·shared만), 모든 도메인 → process ✅. 승격 경로: sub-feature → `_shared/<cluster>/`(도메인 내) → `features/process/`(도메인 횡단), 각 단계는 실소비처 발생 시에만 (§2.B 룰 5 동일).

**적용 도메인 (webAdmin)**:
| 도메인 | 분류 |
|---|---|
| `event/schedule`·`auth`·`company/group`·`event/transport`·`event/event-list`·`event/member`·`company/orgnz`·`event/room` | sub-feature 분리 |
| `account`·`mypage`·`client`·`notification`·`sms`·`company/hrCode`·`company/company-list` | flat |

## 공통코드 (`@repo/common-code`)

```typescript
import { useCodeList } from '@repo/common-code'

const { list } = useCodeList('GENDER')                 // list 기본: N 포함 전체
const { list: forUi } = useCodeList('GENDER', true)     // list만 displayYn 'N' 제외
// 반환: { data, list, map, isLoading } — map 은 항상 전체 codeId→label
```

- 구 `shared/stores/commonCodeStore.ts` · `entities/commonCode/*` 직접 사용 금지
- 그리드 컬럼에 코드명 필요 시 props 로 `codeMap` 주입 (FSD 위반 방지)
- **표시는 `codeName`만** — `codeNickname`·`codeDescription` 표시 폴백 금지. **raw codeId fallback 금지**(`map[code] ?? ''` / `|| '-'`, raw 코드 노출 금지 — 빈 칸이 적재 누락 신호)
- **UI 분기(아이콘·Badge variant)는 codeId**(서버 enum) 비교 — codeName 문자열 비교 금지(서버 라벨 변경 시 회귀)
- **하드코딩·thin-wrapper 훅·FALLBACK 배열 금지** — `useCodeList('TYPE')` 직접 사용. (good/bad·구조분해 네이밍 상세는 `docs/COMMON-CODE-GUIDE.md`)
- **비인증 화면**(`/auth/sign-up` 등): `CommonCodeProvider` 미동작 → `useCodeList`는 빈 결과. **`useGuestCodeList`** (`shared/hooks/useGuestCodeList.ts`) + **`GUEST_COMMON_CODES`** (`shared/constants/guestCommonCodes.ts`) SSOT 사용. 도메인 래퍼는 `useGuestXxx` 형태로 별도 export (예: `useGenderOptions` vs `useGuestGenderOptions`). 상세: [COMMON-CODE-GUIDE.md](./docs/COMMON-CODE-GUIDE.md) §「비인증(guest) 화면용 정적 코드」

## 인증 / 토큰 아키텍처

> 구현 원리·상세 팩트: [`.claude/knowledge/auth.md`](../.claude/knowledge/auth.md) — 이 절은 **강제 규칙과 금지 패턴**을 기술한다. 구현 WHY(다탭 bounce-back 방지 원리, RT 회전 타이밍 등)는 auth.md를 참조한다.

- **AT 저장소**: **`localStorage('auth-access-token')`** + `_memoryAT` 캐시. 탭 간 공유·다탭 refresh 경쟁 완화. XSS 시 AT 노출 표면 있음(httpOnly 미사용 타협)
- **F5·신규 탭**: hydrate 후 디스크 AT 동기화(`AuthInit`); 없을 때만 401 → refresh → `setTokens`
- **RT 다 탭**: `setup.ts`의 `getRefreshToken`은 **`getRefreshTokenFromAuthPersist()` 디스크 우선** → 다른 탭에서 갱신된 RT로 refresh. refresh 실패 시 RT 재비교는 **`peekRefreshTokenForSupersedeCheck`**(동기, `pickRefreshTokenForApi`와 동일 규칙)만 사용 — catch에서 `getRefreshToken` 재Await하지 않음. `AuthInit`은 `storage`로 `auth-storage`·`auth-access-token` 동기화·제거 시 `clearAuth`
- **AuthInit**: persist hydration 후 `authReady: true` + `storage` 리스너. `auth-storage` 변경 시 **`withPersistWriteSuppressed`** 내부에서 persist 슬라이스를 Zustand에 병합(`setState`) + `authEpoch++` — StorageEvent 수신 탭에서 persist가 `auth-storage`를 다시 `setItem`해 원본 탭에 재전파하는 ping-pong 방지. `becameAuthenticatedViaOtherTab`·`isOtherTabUserChange`·`isOtherTabCompanyChange`·`routeResyncFromMerge` 중 하나라도 true이면 `navigateToSessionAfterCrossTabSync`(로그인 완료와 동일 목적지 규칙)로 정렬. `auth-storage` 제거(로그아웃) 시 `clearAuth()` → **`navigate('/')` 즉시** → `checkAndMarkAuthErrorUi()` 통과 시 **확인용 alert**. `onAccessTokenStorage`(`auth-access-token` 키)에서는 `setState` **전면 금지** — `setAccessToken`(메모리)만 갱신. AT Zustand 동기화는 `auth-storage` onStorage 핸들러가 localStorage에서 AT를 읽어 처리
- **Refresh 인터셉터**: `isRefreshing` + `failedQueue` (**같은 탭** 큐, `api/src/http/refresh.ts`). **다 탭**: `setupApi`에 넘기는 **`wrapTokenRefreshExecution`** → **`withRefreshLock`**(Web Locks `webadmin-auth-refresh`) + **`runRefreshOnce`**. refresh 실패 **`onAuthError`**: `clearAuth`만(이중 Abort 방지); `checkAndMarkAuthErrorUi`(`localStorage` try/catch)
- **로그아웃·세션 교체**: `auth/requestScope` **AbortSignal** + **`mergeWithLogoutAbort`**(알림 SSE) + 스토어 **`authEpoch`**. `@repo/api` 요청에 signal 합성·응답 epoch 불일치 **`SESSION_SUPERSEDED`**, 취소 **`REQUEST_ABORTED`**. **`clearTokens`**: `withPersistWriteSuppressed` 내부에서 `clearAuthStorageOnly` + **`authEpoch++`**(refresh 실패 직후 in-flight 200 방지); **`clearAllAuthStorage`**: abort+키; `onAuthError`→`clearAuth`만. **`clearAuth()`** 도 `withPersistWriteSuppressed` 래핑 — `auth-storage` removeItem 직후 Zustand persist가 setItem으로 재생성하는 무한 사이클 방지
- **`withPersistWriteSuppressed` 사용처 (5곳)**: ① `clearAuth()`(store.ts) ② `clearTokens()`(setup.ts) ③ AuthInit `onStorage` 핸들러의 다탭 병합 `setState` ④ `applySwitchClientSuccess` 내 `setTokens` (applyAuthSession.ts) ⑤ `applyLoginFromContext` 내 `setTokens` (applyAuthSession.ts) — 모두 localStorage에 이미 올바른 값이 있으므로 persist 재기록 불필요
- **조직 전환 다탭 보호**: **`useSwitchClient.handleSwitchClient`가 `withSwitchClientLock`으로 `mutateAsync` 전체**(API~`applySwitchClientSuccess` 완료) 직렬화(`shared/lib/auth/withLock.ts`) + `isSwitchClientInProgress`/`setSwitchClientInProgress`(`shared/lib/auth/switchClientState.ts` — 동일탭 플래그 + localStorage `webadmin-switch-client-in-progress` 30초 TTL 다탭 보호) + `NotificationInit` force-logout 억제(**`WEB_SINGLE_SESSION`만** — `isSwitchClientInProgress()` true **또는** `shouldIgnoreWebSingleSessionForceLogout()`(`singleSessionGrace.ts` TTL 유예) 중 하나라도 true이면 noop; `force-logout-reason-messages.md` SSOT, FE 임의 reason 금지). **`onAuthError` 전환 중 로그아웃 차단**: `isSwitchClientInProgress()` 가드 — `getUserContext` 재시도 대기(최대 ~30초) 중 다른 API의 refresh가 429를 받아도 `clearAuth`로 이어지지 않음. **마스킹 세션 자동 revoke**: `MaskingSessionProvider`의 `useAuthStore.subscribe()` 구독 → `currentClient.clientNo` 변경 시 `useMaskingSessionStore.getState().revoke()` 호출 (같은 탭 전환). 다탭 전환은 `AuthInit.isOtherTabCompanyChange` 시 `useMaskingSessionStore.revoke()` 호출 — 새 회사에서 구 회사 마스킹 권한이 남지 않도록 보장
- **Refresh endpoint**: `POST /session/refresh` (NOT `/login/refresh`, NOT `/auth/refresh`)
- **BIZ_ERROR_CODES 31014~31019**: REFRESH_TOKEN_EXPIRED · INVALID · REUSE_DETECTED · DEVICE_CONFLICT(31017) · DEVICE_MISMATCH · INACTIVE
- **DEVICE_CONFLICT (31017)**: `useLogin` / `useSelectClient` / `useSwitchClient` 에서 Alert 후 강제 로그아웃 (동일 패턴 — `getSwitchClient` 에도 동일하게 적용)
- **clearAuth()** 는 `authReady: true` 포함 — 미인증 = confirmed(settled) 상태

## UserRole 주의 (혼동 주의)

| 위치 | 형식 | 예 |
|------|------|-----|
| 서버 API (`userRole`) | **codeId** | `'O' \| 'R' \| 'A' \| 'U' \| 'P'` |
| Zustand store (`user.userRole`) | **codeId (동일)** | `'O' \| 'R' \| 'A' \| 'U' \| 'P'` |

- **코드 매핑**: O=총관리자, R=대표관리자, A=관리자, U=일반/사용자, P=운영파트너
- `mapServerUserRoleToUserRole`: codeId(`O/R/A/U/P`) 및 구형 문자열(`OWNER/ADMIN/USER/PARTNER/REPRESENTATIVE_ADMIN`) 모두 codeId 로 정규화
- `navigateAfterLoginComplete` 은 `mapServerUserRoleToUserRole(response.userRole)` 로 codeId 변환 후 비교
- `useTermsReagree` 는 `user?.userRole` (codeId) 비교
- `ROLE_PERMISSIONS` 키도 codeId (`O`/`R`/`A`/`P`/`U`)
- **O(총관리자) vs R(대표관리자) — 테넌트 접근 범위가 다름**: `ROLE_PERMISSIONS['R'] = Object.values(PERMISSIONS)` 로 **테넌트 내부 기능 권한 집합**은 O와 동일하지만, **테넌트(회사) 접근 범위는 다르다** — **O는 모든 테넌트(회사)에 크로스 접근**, **R은 본인 테넌트(회사) 한정**. 따라서 다회사 선택·전환 UI(예: orgnz 도메인 `useScopedOrgnzTree`, `routes/.../orgnz/list.tsx`, 조직 엑셀 업로드·다운로드 `targetClientNo` 분기)는 **`hasRole('O')` 만** 멀티 테넌트로 취급하며 R은 본인 회사로 처리한다. `ROLE_PERMISSIONS` 의 R=O 는 "같은 권한"이 아니라 "같은 기능 권한 집합"일 뿐임에 주의

## 알림 시스템

**현재 구현**: `NotificationInit`에서 `authReady && 로그인 && currentClient && accessToken`일 때 `useNotificationListFetch` + `useNotificationSSE` 동작.

- **REST**: `@repo/api/notification` — `getNotificationList` (`POST /notifications/getNotificationList`), `updateNotificationRead` (`POST /notifications/updateNotificationRead`, body `{ notificationNo }`), `updateAllNotificationRead` (`POST /notifications/updateAllNotificationRead`, body `{}`)
- **SSE**: `POST /sys/v1/sse/connect` (시스템 Gateway), Bearer, `@microsoft/fetch-event-source`, body **`{}`** (Thin-event B — `current` 폐기). URL 조립: `buildSysApiUrl` + `getApiConfig` → **`@/shared/config/api`** (entities에서 `@repo/api` 직접 import 금지)
- `useNotifications`: 동일 queryKey 캐시 구독(`enabled: false`) + 미읽음(`unreadCountCurrentClient`)
- `useNotificationSSE`: `notification-arrived` / `client-notification-arrived` / `notification-read` → 목록 `invalidateQueries`; `common-code-changed`·`code-mapping-changed` → jitter+디바운스 후 `refresh()` / `['code-mapping']` invalidate; `force-logout` → `onForceLogout` (entities에서 auth store 직접 import 금지)
  - `CODE_MAPPING_QUERY_KEY = ['code-mapping'] as const` — `useNotificationSSE.ts`에서 **export** (ARCHITECTURE 규칙 15 준수 예비; 향후 code-mapping entities 훅이 생기면 그 파일로 이전)
- **force-logout reason 분기** (구현: `entities/notification/sseForceLogout.ts` · 9종 확정, 서버 `message` 직접 사용 — `../../server-docs/docs-api/event-catalog/force-logout-reason-messages.md`): `CLIENT_SWITCH`는 **SSE에서 noop** (AuthInit storage 리스너가 다탭 회사 전환을 처리); **조직 전환 중**(`isSwitchClientInProgress()` true **또는** `shouldIgnoreWebSingleSessionForceLogout()`(`singleSessionGrace.ts` TTL 유예) true) **`WEB_SINGLE_SESSION`만** noop — 문서에 정의된 코드만 억제. 그 외는 `isAuthenticated` guard(중복 `clearAuth` 방지 — 비멱등·`authEpoch++`) → `clearAuth` → **`navigate('/')` 즉시** → `checkAndMarkAuthErrorUi()` 통과 시 **확인용 alert**(`data.message`, null이면 `DEFAULT_FORCE_LOGOUT_MESSAGE`). 리다이렉트 후 alert이므로 여러 경로(force-logout·onAuthError·다탭 로그아웃) 동시 발동 시 alert 하나만 노출. 클라이언트 측 reason→메시지 Record 없음. `forceLogoutFired` dedup guard — 동일 연결 내 연속 이벤트 중복 방지. SSE 카탈로그: `../../server-docs/docs-api/event-catalog/sse-event-catalog.md`
- SSE 수신 이벤트(카탈로그): `notification-arrived`, `client-notification-arrived`, `notification-read`, `common-code-changed`, `code-mapping-changed`, `force-logout`, `system-broadcast`(noop), `connected`/`heartbeat`/`superseded`(무시)
- **수명**: 최초 `enabled` 시 connect 한 유지. 조직·토큰 갱신은 서버가 동일 커넥션에 맞춤(프론트는 재연결·body에 `clientNo` 없음). 로그아웃 시 **`mergeWithLogoutAbort`**(전역 abort) + `enabled` false → abort
- `openWhenHidden: true` — 비활성 탭에서도 연결 유지

## PII 마스킹 해제

- `@repo/api/pii-mask-unlock` 모듈: `grantMaskUnlock`(10분 TTL), `refreshMaskUnlock`(TTL 갱신), `revokeMaskUnlock`(즉시)
- 허용 역할: O/R/A/P — USER(U) 차단 (`36002`)
- Rate limit: 1시간 5회 (`38002`)
- SMS 인증 MU authType → `@repo/api/mobile-auth` `insertAuthSmsAuth`/`updateAuthSmsAuthVerify`
- **FE 플로우**: 권한 API 성공 후 `entities/masking` 세션 반영 → `invalidateQueries({ refetchType: 'active' })` (grant/revoke/만료 공통). 상세는 [`docs/FRONTEND-DEVELOPMENT-GUIDE.md`](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) §4.7 · [`.claude/knowledge/webadmin.md`](../.claude/knowledge/webadmin.md) §PII
- **마운트 가드 + wrapper hook**: 회사 상세·구성원 수정 폼은 진입 시 `useRequireMaskingAuth()` 호출 → 글로벌 `MaskingAuthHost`(AppProviders 마운트)가 인증 팝업 자동 트리거. 미인증 시 `<fieldset disabled={!maskingEnabled}>` 로 폼 비활성(`RadioCardGroup`은 명시 `disabled` 추가). 다른 features 는 `entities/masking/store` 직접 import 금지(`*_CROSS_DOMAIN_STORE_BAN` 위반) — **`features/masking/useMaskingEnabled`** wrapper 만 사용
- **`features/masking` 파일**: `useMaskingToggle.ts`(SMS 인증+grant/revoke/refresh), `useRequireMaskingAuth.ts`(마운트 가드), `useMaskingEnabled.ts`(세션 활성 여부 wrapper), `useMaskingCountdown.ts`(세션 TTL 카운트다운 wrapper hook, widgets 소비), `maskingAuthHostStore.ts`, `ui/MaskingTogglePopup.tsx`·`MaskingAuthHost.tsx`
- **다탭 크로스탭 동기화**: `entities/masking/store.ts` — **`localStorage`** persist 사용. `MASKING_SESSION_STORAGE_KEY` export + `withMaskingPersistWriteSuppressed` 억제 유틸(`shared/lib/persistWriteSuppressor`의 `createPersistWriteSuppressor()` 팩토리를 내부 사용. auth `storage.ts`의 `withPersistWriteSuppressed`는 foreign-kick 가드와 얽혀 별도 구현 유지.). `MaskingSessionProvider`가 `storage` 이벤트 리스너로 다른 탭의 grant/revoke 를 수신 → 억제 래핑 후 `setState` → ping-pong 방지. 신규 탭은 Zustand persist hydration 으로 자동 반영(BroadcastChannel 불필요)

## mutation 패턴 (try/catch handler)

webAdmin의 mutation 훅은 **try/catch handler + 성공 후 `invalidateQueries` 재조회** 패턴을 표준으로 한다.

**에러 alert 전역 위임**: `MutationCache.onError` 전역 핸들러(`shared/config/query-client.ts`)가 서버 `message`가 있는 에러를 `AlertProvider`로 자동 표시한다. 각 훅의 catch에서 `alert.error(getApiErrorMessage(...))` 호출은 이중 표시를 유발하므로 **금지**한다.

> **appUser도 동일 모델** — 전역 `MutationCache.onError`(toast)·`meta.silent` opt-out. 에러 문구는 서버 message 그대로(FE 폴백 없음, app `errorFallback` 미사용). 교차표: [`.claude/knowledge/conventions.md`](../.claude/knowledge/conventions.md) §mutation 에러 모델.

**시스템 에러 오버레이** (appUser 동일): `classifySystemError` → `NETWORK_ERROR`·HTTP/`code` 5xx 는 `SystemErrorPage` (`routes/__root.tsx`, [§앱 마운트·RouterProvider](#앱-마운트routerprovider)). 4xx·비즈는 Alert. `meta.silent` 시 Query/Mutation 전역 핸들러 opt-out.

**낙관적 업데이트(`queryClient.setQueryData` 선행) 사용 금지** — 서버 응답 전 UI를 미리 변경하면 실패 시 롤백 복잡도가 높아지고, 서버 실제값과 캐시 불일치 버그가 생긴다. **SSE·polling이 있는 화면**은 invalidate만 해도 즉시 재조회되므로 낙관적 업데이트가 불필요하다.

```typescript
// ✅ 표준 패턴 — try/catch handler + invalidateQueries (에러 alert는 전역 핸들러)
export const useUpdateGroup = () => {
  const { alert } = useAlert()
  const queryClient = useQueryClient()
  const mutation = useMutation({ mutationFn: updateGroup })

  const handleUpdate = useCallback(async (data: GroupFormData) => {
    try {
      await mutation.mutateAsync(data)
      await alert.success(MSG.group.memberUpdated)  // 문구는 MSG 카탈로그 · await = 사용자 확인 대기
      queryClient.invalidateQueries({ queryKey: ['group'] })
    } catch {
      // 에러 alert는 MutationCache.onError 전역 핸들러가 처리
      // 서버 message가 있으면 자동 표시, 없으면 사일런트
    }
  }, [mutation, alert, queryClient])

  return { handleUpdate, isPending: mutation.isPending }
}
```

> 변형 패턴 코드 예시(`meta: { silent: true }` 특수 에러 분기 · 금지 케이스: catch 내 `alert.error` · 낙관적 업데이트 롤백 · store null guard)는 [`.claude/knowledge/webadmin.md` §mutation 패턴](../.claude/knowledge/webadmin.md) 정본 — always-on에 예시를 중복하지 않는다.

**`features/*/use*.ts`에서 `@repo/api` 호출**: 반드시 **`useMutation`/`useQuery`** 로 감싼다. wrapper에서 `await someApi()` 직접 호출 시 `MutationCache.onError`가 동작하지 않아 비즈 에러 alert가 누락될 수 있다(예: `useVerifyBizAuth`·`usePhoneChangePopup`).

**meta: { silent: true } 사용 대상**: auth 뮤테이션(DEVICE_CONFLICT 등 특수 에러 자체 처리), 특수 비즈 에러 코드 분기가 필요한 뮤테이션, **catch에서 `null`을 반환해 에러를 삼키는 파일 업로드 패턴** (전역 핸들러가 alert를 표시하면서 호출부는 성공으로 처리되는 이중 표시 방지). **초대 accept/reject·`useInviteSignup`·`useGetInviteInfo`** — 분기 SSOT `features/auth/inviteApiError.ts` (auth 도메인 implicit shared). **위임 후보 조회**(`useDelegatePermissionSearch` — 팝업 오픈 `useQuery`)·**자동완성 onSearch**(`shared/hooks/useSingleComplete`) — 실패 시 빈 목록, alert 없음. 나머지는 전역 핸들러에 위임하고 silent 불필요.

**참고 — 교통수단 배정 저장** (`useTransportAssignmentSave`): `37404`(재배정 확인 필요)는 `'reassign_required'` 반환으로 UI 분기. delete 후 insert 실패 시 재배정 confirm에서 [아니요] 선택하면 delete만 반영됨 — `TransportAssignmentModal`에서 `alert.info`로 안내 후 모달 닫기.

**store 값 null guard (`mutationFn` 내부)**: `mutationFn`이 Zustand store에서 읽은 값(예: `selectedEventCode`)에 의존하고 해당 값이 `null`일 수 있을 때, `?? ''` 빈 문자열 폴백 **금지** — **`Promise.reject`로 early return**한다(에러는 전역 `MutationCache.onError`). 코드 예시: knowledge/webadmin.md §mutation 패턴.

**예외(문서화 필수)**: 알림 읽음 처리(`useNotificationActions`)는 SSE 재조회까지의 시각적 지연을 줄이기 위해 낙관적 업데이트를 유지한다. 이 외에 낙관적 업데이트를 추가하려면 팀 리뷰 후 이 문서에 사유를 명시한다.

**도메인 일괄 무효화**: 같은 화면·연관 API가 바뀌었을 때 여러 queryKey를 수동 나열하지 말고, 해당 서브도메인 `features/.../queryKeys.ts`의 `invalidate*` 함수를 쓴다. 예: 객실 `invalidateRoomAssignmentDomainQueries(qc)`, 참가자 특정 행사 `invalidateMemberQueriesForEvent(qc, eventCode)`, 조직 `invalidateOrgnzQueries(qc)`, 구성원/그룹 `invalidateGroupQueries(qc)`. 목록과 표(table) 위치는 [FRONTEND-DEVELOPMENT-GUIDE §7.4](./docs/FRONTEND-DEVELOPMENT-GUIDE.md#74-querykey-위치와-도메인-무효화-ssot).

## 공통 유틸 규칙

### 전화번호 unformat

전화번호 입력값에서 숫자 외 문자를 제거할 때 `.replace(/\D/g, '')` 직접 사용 금지. 반드시 `formatPhone.unformat()` 사용.

```typescript
import { formatPhone } from '@/shared/lib/format'
const raw = formatPhone.unformat(formData.repTelNo)  // "010-1234-5678" → "01012345678"
```

### 날짜 digits 추출 (YYYYMMDD)

선택된 날짜 ID·점 구분 날짜 문자열 등에서 숫자만 추출해 8자리 `YYYYMMDD`(API/DB 저장 포맷)를 만들 때 `.replace(/\D/g, '').slice(0, 8)` 직접 작성 금지. 반드시 `toYmd()` (`@/shared/lib/format`) 사용.

```typescript
import { toYmd } from '@/shared/lib/format'
const eventDate = toYmd(selectedDate.id)  // "2026-05-18" → "20260518"
```

### 숫자 전용 Input

사용자 입력 필드에서 정수만 받을 때 `<Input onChange={(e) => set(e.target.value.replace(/\D/g, ''))} />` 패턴 직접 작성 금지. 반드시 `<InputNumber>` (`@/shared/ui/input-number`) 컴포넌트 사용 — 내부에서 `useNumberInput` 으로 IME·소수·음수·min/max 처리.

```typescript
import { InputNumber } from '@/shared/ui/input-number'
<InputNumber value={maxParticipants} onChange={setMaxParticipants} placeholder="숫자를 입력해 주세요." />
```

### 파일 다운로드

Blob 응답을 브라우저로 다운로드할 때 `URL.createObjectURL` + `createElement('a')` 인라인 패턴 직접 작성 금지. 반드시 `downloadBlob()` 유틸 사용.

```typescript
import { downloadBlob } from '@/shared/lib/downloadBlob'
downloadBlob(blob, '파일명.xlsx')
```

**파일 위치**: `shared/lib/downloadBlob.ts`

엑셀/파일 다운로드 뮤테이션 훅은 **`useExcelDownload`** (`shared/hooks/useExcelDownload.ts`)로 작성한다. `useMutation` + `downloadBlob` + 선택적 `alert.success` 패턴을 1줄로 흡수한다.

```typescript
import { useExcelDownload } from '@/shared/hooks/useExcelDownload'

const downloadMutation = useExcelDownload({
  mutationFn: () => downloadExcelOrgnzList(clientNo),
  buildFilename: () => '조직목록.xlsx',
  // successMessage: '다운로드 완료' // 선택
})
// 사용: downloadMutation.mutate(undefined) / downloadMutation.isPending

// 변수(vars)가 있는 경우 (업로드 실패 내역 등 조건부 다운로드 포함)
const failListDownloadMutation = useExcelDownload<string>({
  mutationFn: (redisKey) => downloadExcelUploadFailList(redisKey),
  buildFilename: () => '업로드실패내역.xlsx',
})
// 사용: failListDownloadMutation.mutate(result.redisKey)
```

**금지**: features 코드에서 `downloadBlob` 직접 호출 — `onSuccess` 인라인·`async` 콜백 내부 모두 금지. 예외 없이 `useExcelDownload`로 교체. `UseExcelDownloadParams` 타입에 `onError` 파라미터가 없으므로 전달 불가 — 에러는 전역 `MutationCache.onError`에 위임한다.

## 행사 도메인 — 라우트 진입 시 fresh data

`/event/{schedule,member,room,transport}/list` 4개 라우트의 행사 선택 진실은 **URL search param** `eventCode` (+ 보조 필드 `eventNo`, `startDate`, `endDate`). 라우트마다 `validateSearch: eventRouteSearchSchema` (`features/event/eventRouteSearch`) + `Route.useSearch()` + `useEventSelectionFromSearch(search)` 호출로 search → store 단방향 hydrate(**상세 API 전 URL 선반영** — `eventSelectionConstants`). `useFreshOnRouteEnter(FRESH_KEYS)` 는 캐시 폐기만 담당. 그리드·SelectEvent 의 navigate 는 `navigate({ to, search: { eventCode, ... } })` 만 호출하며 store 직접 mutation 없음. 상세: [ARCHITECTURE.md §10](./docs/ARCHITECTURE.md).

## 새 feature 추가 체크리스트

1. 도메인 결정 (event vs company vs 신규)
2. 서브도메인 단위로 `features/<domain>/<sub>/` 생성
3. UI: `ui/`, API hook: 루트, 타입: `types.ts` (`api/` 폴더 금지)
4. 공통코드 필요 시 `@repo/common-code` 사용
5. queryKey 상수는 **entities** 조회 훅 파일에 인라인 export. 서브도메인 단위 무효화 묶음이 필요하면 해당 `features/.../queryKeys.ts`에 `invalidate*` / `useInvalidate*` 추가(§7.4)
6. 서버 페이지네이션은 `useListPagination()` 사용 (`shared/hooks/useListPagination.ts`)
7. import 규칙 위반 없는지 lint 확인
8. `pnpm -F webAdmin lint && pnpm -F webAdmin type-check` 통과

## 참고

보조 레퍼런스: [`.claude/knowledge/webadmin.md`](../.claude/knowledge/webadmin.md), [`auth.md`](../.claude/knowledge/auth.md), [`api.md`](../.claude/knowledge/api.md).
