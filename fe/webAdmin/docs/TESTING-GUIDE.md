# 테스트 가이드 (Jest + React Testing Library)

> **대상**: 테스트 코드를 작성하는 인원  
> **스택**: `fe/webAdmin/package.json` 기준 — **Jest 30.3.x** + **ts-jest 29.x** + jsdom · **React Testing Library 16.3.x** · `@repo/api` 패키지는 **별도 Jest 29.x** (`fe/packages/api/jest.config.cjs`, node 환경)
>
> **정본:** Jest/Playwright 스크립트·의존성은 `fe/webAdmin/package.json`, 단위 설정 `fe/webAdmin/jest.config.cjs`·`jest.setup.js`·`tsconfig.jest.json`, E2E 타입 검사 `tsconfig.e2e.json`(`pnpm type-check:e2e`), Playwright 설정 **`fe/webAdmin/playwright.config.ts`** (`testDir: ./e2e`). Jest 전용 `setupFilesAfterEnv`는 [jest.config.cjs](../jest.config.cjs) 참고.

---

## 1. 프로젝트 테스트 설정

이 프로젝트는 **Jest**와 **React Testing Library**로 테스트합니다.

| 항목 | 내용 |
|------|------|
| **Jest** | ts-jest, jsdom (`jest-environment-jsdom` 30.x) |
| **설정** | `jest.config.cjs`, `jest.setup.js`, `tsconfig.jest.json` |
| **테스트 파일** | `src/**/*.{test,spec}.{ts,tsx}` (`testMatch` 동일) |
| **TypeScript** | `tsconfig.jest.json`이 `tsconfig.app.json`을 확장 — `types`에 `jest` 포함, `exclude: []`로 테스트 파일 포함. `tsconfig.json` project references에 등록되어 IDE·`tsc -b`가 단위 테스트 파일을 인식. **E2E 스펙(`e2e/**/*.ts`)은 references에 넣지 않음** — `pnpm type-check:e2e`(`tsc -p tsconfig.e2e.json`)로 별도 검사 |
| **커버리지** | `pnpm test:coverage` (= `jest --runInBand --coverage`) — `jest.config.cjs`에 **global** 기준 statements/branches/functions/lines 각 **70%** (`coverageThreshold`). **현 시점 미달** 상태이므로 진단/리포트 생성용으로만 사용. CI(`verify_admin`)는 `test:run`만 강제하며 coverage 임계치는 강제하지 않는다 |
| **moduleNameMapper — React 단일 인스턴스** | `jest.config.cjs`에서 `react`, `react-dom`, `react/jsx-runtime` 을 모두 워크스페이스 루트 `node_modules/react` 로 고정. webAdmin·appUser·root react 가 모두 19.2.5 로 통일되었으나, Zustand·TanStack Query 등이 자체 노드모듈에 별개 React 인스턴스를 가질 경우 hook dispatcher 충돌이 발생하므로 단일 인스턴스를 강제한다 |
| **`ws` (transitive)** | `jest-environment-jsdom` → `jsdom`이 WebSocket mock용 `ws` 8.x 사용. **테스트 코드·앱 소스에서 `ws` import 없음.** audit 대응은 `fe/package.json` `pnpm.overrides` — [`.claude/knowledge/monorepo.md`](../../.claude/knowledge/monorepo.md) §pnpm 의존성 보안 |

### 실행 방법

```bash
# watch 모드 (파일 저장 시 자동 재실행)
pnpm test

# 한 번만 실행 (CI·커밋 전)
pnpm test:run

# 커버리지 리포트 생성 (진단용 — threshold 70% 미달 시 exit 1, CI 강제 X)
pnpm test:coverage
```

---

## 2. 유틸 함수 테스트

입력/출력이 명확한 순수 함수부터 시작하는 것이 가장 쉽습니다.

### 2.1 테스트 파일 맵

> 테스트는 소스 옆 co-location (`src/**/*.{test,spec}.{ts,tsx}`). 파일별 검증 포인트 맵(MR 리뷰용)은 [`.claude/knowledge/webadmin-tests.md`](../../.claude/knowledge/webadmin-tests.md) 참조.

### 2.2 기본 구조

`import { describe, it, expect } from '@jest/globals'` 후 표준 `describe` / `it` / `expect` 구조 — 일반 문법은 [Jest 공식 문서](https://jestjs.io/docs/getting-started) 참고. 실제 예제: `src/shared/lib/utils.test.ts` (`cn`).

### 2.3 자주 쓰는 expect

일반 matcher(`toBe`·`toEqual`·`toThrow`·`toHaveBeenCalledTimes/With` 등)는 [Jest 공식 문서](https://jestjs.io/docs/expect) 참고. DOM 존재는 RTL `expect(screen.getByText('제목')).toBeInTheDocument()`, a11y 단언은 §2.4.

### 2.4 접근성(a11y) 테스트

이 프로젝트는 **jest-axe**로 axe-core 기반 접근성 검사를 수행합니다 — `render` 후 `expect((await axe(container)).violations).toHaveLength(0)` 단언.

- 적용 예시: `select-box.test.tsx`, `LoginForm.test.tsx`, `UserCard.test.tsx`

### 2.5 타이머·비동기 (jest)

`beforeEach`에서 `jest.useFakeTimers()` → `jest.advanceTimersByTime(ms)`로 시간 진행 → `afterEach`에서 `jest.useRealTimers()` 표준 패턴 — 실제 예제: `src/shared/lib/utils.test.ts` (`debounce`).

---

## 3. React 컴포넌트 테스트

### 3.1 기본 패턴

`render(<C />)` → `screen.getByRole('button', { name: /…/i })` → `fireEvent.click` 표준 RTL 패턴 — 일반 문법은 [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/) 참고.

> **참고**: 클릭 시뮬레이션은 `fireEvent`로 충분합니다. 사용자 입력 연속 시뮬레이션이 필요하면 `@testing-library/user-event` 패키지를 추가할 수 있습니다.

### 3.2 쿼리 우선순위 (React Testing Library 권장)

**getByRole** > getByLabelText > getByPlaceholderText > getByText > **getByTestId(최후 수단)** — 상세: [Testing Library 쿼리 우선순위](https://testing-library.com/docs/queries/about/#priority). Playwright 셀렉터의 프로젝트별 함정은 §7.5.

### 3.3 Provider가 필요한 경우

프로바이더(QueryClient, Router 등)가 필요한 컴포넌트는 래핑합니다.

```tsx
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { LoginForm } from '@/features/auth/login/ui/LoginForm'

const createWrapper = () => {
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return ({ children }: { children: React.ReactNode }) => (
    <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
  )
}

describe('LoginForm', () => {
  it('이메일·비밀번호 입력 필드가 있다', () => {
    render(<LoginForm />, { wrapper: createWrapper() })
    expect(screen.getByLabelText(/이메일/i)).toBeInTheDocument()
    expect(screen.getByLabelText(/비밀번호/i)).toBeInTheDocument()
  })
})
```

---

## 4. Mock (외부 의존성 가짜 만들기)

### 4.1 모듈 Mock

```ts
// @repo/api 루트 mock (에러 유틸 등)
jest.mock('@repo/api', () => ({
  getApiErrorMessage: jest.fn((_, fallback) => fallback),
  parseApiError: jest.fn(() => ({ code: 0, message: '에러' })),
}))

// @repo/api/auth 등 서브모듈 mock
jest.mock('@repo/api/auth', () => ({
  login: jest.fn().mockResolvedValue({ type: 'LOGIN_COMPLETE', accessToken: 'mock-token' }),
  getUserContext: jest.fn().mockResolvedValue({ userNo: 1, email: 'test@example.com' }),
}))

// buildApiUrl mock (필요 시)
jest.mock('@/shared/config/api', () => ({
  buildApiUrl: jest.fn((path: string) => `/web/v1${path}`),
}))
```

### 4.2 jest.fn()

```ts
const mockFn = jest.fn()
mockFn('arg1')
expect(mockFn).toHaveBeenCalledWith('arg1')
expect(mockFn).toHaveReturnedWith(undefined)

// 반환값 지정
const mockWithReturn = jest.fn().mockReturnValue(42)
```

---

## 5. 테스트 파일 위치

| 규칙 | 예시 |
|------|------|
| 테스트할 파일 **옆**에 둠 | `utils.ts` → `utils.test.ts` |
| 같은 디렉터리 | `useLogin.ts` → `useLogin.test.ts` |

```
src/shared/lib/
├── utils.ts
├── utils.test.ts
├── auth/                          # 인증·세션·다탭 동기화 인프라
│   ├── storage.ts
│   ├── storage.test.ts
│   ├── refreshManager.ts
│   ├── refreshManager.test.ts
│   ├── withLock.ts
│   └── withLock.test.ts
├── validation/
│   ├── auth.ts
│   ├── auth.test.ts
│   ├── company.ts
│   ├── company.test.ts
│   └── … (primitives + 각 *.test.ts — 배럴 `index.ts` 없음)
```

---

## 6. 우선순위 (이 프로젝트 권장)

1. **유틸 함수** (`shared/lib`) — 입력/출력 검증, 가장 쉽고 빠름
2. **폼 검증** — Zod 스키마·`shared/lib/validation/*.test.ts`로 도메인별 검증
3. **훅·API** — Mock 후 “호출이 성공한다”, “스토어가 바뀐다” 수준
4. **컴포넌트** — React Testing Library로 “렌더 후 특정 요소 존재” 정도부터

> **보안·세션 인접 순수 유틸은 단위 테스트 의무 + 분기 단언** — 인증·토큰·다탭 동기화에 직접 닿는 `shared/lib/auth/*` 순수 유틸(`singleSessionGrace`·`errorUiCoalesce`·`refreshManager`·`withLock`·`storage`)은 핵심 분기(TTL 경계·억제 on/off·epoch 일치 여부 등)를 **명시적으로 단언**하는 단위 테스트를 갖춘다. 회귀 시 force-logout 오발·세션 탈취로 직결되므로 «있으면 좋음»이 아니라 의무다. (현재 5개 파일 모두 소스 옆 `*.test.ts` co-location 보유.)

### 추가 단위 테스트를 권장하는 영역 (지속 보강)

다음은 **아직 Jest가 없거나 얇은** 경우가 많은 핵심 경로입니다 (우선순위는 팀과 협의):

| 영역 | 예시 | 비고 |
|------|------|------|
| HTTP 부트스트랩 | `app/api/setup.ts` | `setupApi`·인터셉터·401·refresh 래퍼 |
| 공통코드 동기화 | `entities/notification/useNotificationSSE.ts` (`common-code-changed` → `@repo/common-code` `refresh()`) | Thin SSE; 앱 전역 영향 |
| 복잡한 라우트 페이지 | `routes/_authenticated/**` 일부 | 필요 시 통합·E2E와 병행 |

---

## 7. E2E 테스트 (Playwright)

단위 테스트(Jest)로는 **화면 간 플로우**를 검증할 수 없습니다. 로그인 → 대시보드 → 특정 도메인 페이지 이동 등은 **실제 브라우저**로 확인해야 합니다.

### 7.1 언제 E2E를 쓸까

| 대상 | 단위(Jest) | E2E(Playwright) |
|------|--------------|-----------------|
| 유틸 함수, 훅, 컴포넌트 렌더 | ✅ | - |
| 로그인 후 이동 | - | ✅ |
| 폼 제출 → 성공/에러 화면 | Mock 가능하면 단위 | API 연동 시 E2E |
| 도메인 페이지(행사, 일정 등) 진입 | - | ✅ |

### 7.2 파일 구조 (`fe/webAdmin/e2e/`)

```
e2e/
├── login.spec.ts                  # 로그인 UI(비밀번호 불필요)
├── login-roles.spec.ts            # O/R/A/P/U 권한별( E2E_PASSWORD )
├── auth-smoke.spec.ts             # 다탭 로그아웃·SSE 차단·다탭 엣지케이스( E2E_PASSWORD )
├── signup.spec.ts                 # 가입 UI + 결과 페이지 뒤로가기 차단(E2E_PASSWORD 불필요)
├── public-routes-smoke.spec.ts    # 공개(비인증) 라우트 render-smoke — pageerror 0·크래시 없음(데이터/백엔드 불요)
├── mypage.spec.ts                 # 로그인 후 마이페이지(E2E_PASSWORD)
├── client-select.spec.ts          # 가드·select-client; 멀티 조직 헤더 전환은 org-switch.spec.ts
├── org-switch.spec.ts             # E2E_MULTI_CLIENT_EMAIL — 헤더 SelectBox 조직 전환(목록 2건+)
├── masking-cross-tab.spec.ts      # PII 마스킹 해제 다탭 동기화 (E2E_PASSWORD)
├── masking-mount-guard.spec.ts    # 회사 상세·구성원 수정 폼 마운트 가드 disabled (E2E_PASSWORD)
├── api-field-consistency.spec.ts  # API 필드 정합성 검증 (E2E_PASSWORD)
├── api-endpoints.spec.ts          # API 엔드포인트 검증 (E2E_PASSWORD)
├── api-full-lifecycle.spec.ts     # API 전체 라이프사이클 검증 (E2E_PASSWORD)
├── domain-pages.spec.ts           # 도메인 페이지 진입 검증 (E2E_PASSWORD) — **시나리오 10건**, `beforeEach` 공통 로그인
├── event-insert-region.spec.ts    # 행사 등록 지역 입력 E2E (E2E_PASSWORD)
├── transport-form.spec.ts         # 교통수단 등록 모달 — 비행기(AIR) 폼 UI (E2E_PASSWORD)
├── invite-member-popup.spec.ts    # 구성원 초대 팝업 UI (E2E_PASSWORD) — 버튼 disabled·활성화, 행사 미선택 시 권한·참가자명 disabled, 행사 선택 시 권한 조건부 필수(미선택→초대 disabled, 선택→활성화)
├── user-bulk-invite-api.spec.ts   # 구성원 일괄 초대 API·UI (E2E_PASSWORD) — `downloadInviteTemplate`/`uploadBulkInvite` UploadPayloadResponse·O cross-client `targetClientNo` body 전송
├── event-room-excel-api.spec.ts   # 객실 엑셀 등록 API (E2E_PASSWORD) — `downloadExcelEventRoomTemplate`/`uploadExcelEventRoom` UploadPayloadResponse·failRowList (stay 시드 필요 시 best-effort skip)
├── system-error-pages.spec.ts     # 시스템 에러 전면·오버레이 (/error/network·404, notFound, getEventList 502·abort mock)
├── participant-dual-panel.spec.ts # 참가자 이중 패널 E2E (E2E_PASSWORD) — 일반 일정 PersonnelManagementModal(헤더 전체선택→이동 없이 등록 SELECTED 회귀); 옵션일정 Target `OptionScheduleTargetModal`(목록 「접수 대상자」·`hasTabs={false}`·「수정」). 세트 partial 라디오·등록(insert) 중첩 모달은 단위/E2E 별도
├── role-screen-tour.spec.ts       # 권한(O/R/A/P)별 화면 투어 — 읽기전용, 렌더·API상태·운영관리 도메인 접근차이 단언 (P는 자격 stale 시 soft-skip)
├── ui-lifecycle.spec.ts           # 행사 생성(UI)→목록 노출→삭제(API teardown) self-cleaning
├── ui-event-schedule.spec.ts      # 행사관리 · 일정(이동) 생성·전체참가(updateEventScheduleParticipant 응답 updatedScheduleCount 단언)·수정·삭제 (self-cleaning)
├── ui-event-schedule-cancel.spec.ts            # 행사관리 · 공유 완료 후 선택 일정 「일정 취소」 (self-cleaning)
├── ui-event-schedule-full-participation.spec.ts # 행사관리 · 옵션 자식 체크 후 전체참가 차단·일반일정 미변경 (self-cleaning)
├── ui-event-schedule-share.spec.ts             # 행사관리 · 참가자 등록 후 stale 캐시 없이 일정 공유 확인 팝업 (self-cleaning)
├── ui-event-option.spec.ts        # 행사관리 · 옵션일정 세트 생성→아이템 추가·삭제→세트 삭제→일부참가자 세트(참가자 시드+대상자 staging) (self-cleaning)
├── ui-event-transport.spec.ts     # 행사관리 · 교통수단 등록·수정·삭제 (이동 일정 시드, self-cleaning)
├── ui-event-member.spec.ts        # 행사관리 · 참가자 개별 초대(PII 마스킹 해제 SMS MU 999999) + 일괄초대 양식 다운로드/업로드(빈 템플릿) 경로 (self-cleaning)
├── ui-company.spec.ts             # 운영관리 · 조직 상세 → 구성원 초대(insertInviteUser) + updateCancelInvite 철회 정리 (self-cleaning)
├── ui-company-orgnz.spec.ts       # 운영관리 · 조직 관리 UI (조직명 수정·트리 조작 등, self-cleaning)
├── cleanup-e2e-events.spec.ts    # E2E 누적 행사 일괄 정리 유틸 (E2E_CLEANUP=1 opt-in, 평소 skip)
└── fixtures/
    ├── e2eCredentials.ts          # E2E 계정 정보 (env에서 주입)
    ├── continueAfterLogin.ts      # 로그인 후 이어서 테스트하는 fixture 헬퍼
    ├── uiEventHelpers.ts          # UI 변이 E2E 공용 — loginAdminAndCapture·createEventViaUI·createMoveScheduleViaUI·submitAndExpectSuccess·clickAlert·unlockMaskingViaApi·seedEventParticipantViaApi(마스킹해제+초대+참가P 승격)·cancelInviteByEmail·deleteEventViaApi (apiBaseUrl은 실 백엔드 origin 캡처)
    └── expectUrl.ts               # URL 검증 헬퍼
```

**규모**: spec 파일 **33개**(프로젝트 chromium 1개).

**Playwright 산출물** (실행 시 생성, `.gitignore` — `playwright.config.ts`): `e2e/test-results/` (trace·실패 시 스크린샷 등), `e2e/playwright-report/` (HTML 리포트).

**규칙**: 도메인별로 `{도메인}.spec.ts` 분리. 로그인 필요한 테스트는 `beforeEach`에서 공통 로그인 처리.

### 7.3 실행 방법

- **설정**: `playwright.config.ts` — `baseURL: 'http://localhost:8001'`, `webServer`로 `pnpm dev` 기동(로컬은 이미 8001이 떠 있으면 **재사용**).
- **fe 모노레포 루트**: `pnpm e2e` → `webAdmin` 필터로 E2E 실행.
- **webAdmin 디렉터리**: `pnpm e2e`
- **E2E 스펙만 TypeScript 검사** (앱 `tsc -b`와 분리): `pnpm type-check:e2e` — `fe` 루트에서는 `pnpm type-check:admin:e2e`

```bash
# 터미널 1 — 앱 기동 (8001)
cd fe && pnpm dev:admin

# 터미널 2 — E2E (fe 루트 또는 webAdmin에서 스크립트에 맞게)
pnpm e2e
```

**주의**: E2E는 **실행 중인 앱**(`localhost:8001`)을 가정합니다.

### 7.3.1 전체 스위트 실행 (`pnpm e2e`)

> 결과는 **`VITE_API_BASE_URL`**·계정 **`E2E_PASSWORD`/`E2E_*_EMAIL`**·서버 상태에 따라 바뀐다. 실행 후 `e2e/playwright-report/` HTML 리포트로 세부 결과를 확인한다.

**API·필드 정합 회귀 (초대·객실·조직 등 계약 변경 시 권장)** — 게이트웨이·`E2E_PASSWORD` 필요:

```bash
pnpm -F webAdmin e2e -- e2e/api-endpoints.spec.ts e2e/api-field-consistency.spec.ts
```

**server-docs FE 동기화 회귀 (server-docs 계약 변경 후 권장)**:

```bash
# 단위 — 비밀번호·구성원 R/L·객실 applyToAllStays·단체복 max
pnpm -F webAdmin test:run -- --testPathPatterns="auth.test|memberListUtils|useEventRoomExcelRegister|uniformSettingSchema"
pnpm -F appUser test:run -- --testPathPatterns="validation.test"

# API E2E — 전체 라이프사이클 93건 (serial, owner08 등 E2E_ADMIN_EMAIL 권장)
pnpm -F webAdmin e2e -- e2e/api-full-lifecycle.spec.ts

# API E2E — 참가 일괄 변경만 (폐지된 /admin/ 제외, isolated 시 12-0 선행 데이터 없으면 skip)
pnpm -F webAdmin e2e -- e2e/api-full-lifecycle.spec.ts -g "12-3|12-4"

# UI·기능 E2E — 구성원·단체복·가입(비밀번호 폼)
pnpm -F webAdmin e2e -- e2e/ui-company.spec.ts e2e/ui-event-member.spec.ts e2e/invite-member-popup.spec.ts
pnpm openapi
```

**구성원 일괄 초대 회귀 (O cross-client `targetClientNo`·양식/업로드 스코프 변경 시 권장)**:

```bash
# 단위
pnpm -F webAdmin test:run -- --testPathPatterns="useInviteMemberFile"

# API·UI E2E (게이트웨이 · E2E_PASSWORD)
pnpm -F webAdmin e2e -- e2e/user-bulk-invite-api.spec.ts
```

**교통수단(AIR) 회귀 (폼 검증·UI·API 계약 변경 시 권장)**:

```bash
# 단위
pnpm -F webAdmin test:run -- --testPathPatterns="transportFormSchema|useTransportForm|transportFormUtils"

# API E2E (게이트웨이 · E2E_PASSWORD)
pnpm -F webAdmin e2e -- e2e/api-endpoints.spec.ts -g "비행기"

# UI E2E — 일정이 있는 행사 필요
pnpm -F webAdmin e2e -- e2e/transport-form.spec.ts
```

**시스템 에러 UI 회귀 (Figma 전면·Query 오버레이)**:

```bash
pnpm -F webAdmin test:run -- --testPathPatterns="classifySystemError|query-client.system-error"
pnpm -F webAdmin e2e -- e2e/system-error-pages.spec.ts
```

**단위 (동일 범위 빠른 확인)**:

```bash
pnpm -F webAdmin test:run -- --testPathPatterns="inviteApiError|transportFormSchema|classifySystemError"
```

전체 161건 스위트는 `login-roles`·`masking-mount-guard`·`org-switch`·`api-full-lifecycle` 일부가 **서버 타이밍·테스트 계정·UI 셀렉터**에 민감해 간헐 실패할 수 있다. 계약 검증은 위 API E2E 2파일을 우선한다.

### 7.4 신규 E2E 작성 절차

1. **파일 생성**: `e2e/{도메인}.spec.ts` (예: `event.spec.ts`, `schedule.spec.ts`)
2. **로그인 필요 시** `beforeEach`에서 공통 로그인 처리 (login.spec.ts 패턴 참고)
3. **페이지 이동**: `await page.goto('/경로')`
4. **쿼리**: `page.getByRole`, `page.getByLabel`, `page.getByPlaceholder` 등
5. **단언**: `expect(page).toHaveURL(...)`, `expect(element).toBeVisible()`

**예시 (행사·일정 도메인 — 로그인 후)**:

```ts
// e2e/event.spec.ts
test.describe('행사 목록', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await page.getByLabel(/이메일/i).fill('owner@test.com')
    await page.getByPlaceholder('비밀번호를 입력해 주세요.').fill('owner123')
    await page.getByRole('button', { name: '로그인', exact: true }).click()
    await expect(page).toHaveURL(/\/event\/list/, { timeout: 10000 })
  })

  test('행사 목록이 렌더링된다', async ({ page }) => {
    await page.goto('/event/list')
    await expect(page.getByRole('heading', { name: /행사/i })).toBeVisible()
  })
})
```

**일정 도메인** (`schedule.spec.ts`): `beforeEach`에서 `page.goto('/event/list')` 후 일정 페이지로 이동. `page.getByRole('heading', { name: /일정/i })` 등으로 검증.

### 7.5 쿼리 선택 가이드

Playwright는 **strict mode**라서, 여러 요소가 매칭되면 실패합니다.

| 상황 | 비권장 | 권장 |
|------|--------|------|
| 비밀번호 필드 | `getByLabel(/비밀번호/i)` — 토글 버튼(aria-label="비밀번호 보기")과 중복 | `getByPlaceholder('비밀번호를 입력해 주세요.')` |
| 로그인 버튼 | `getByRole('button', { name: /로그인/i })` | `getByRole('button', { name: '로그인' })` |
| 여러 링크/버튼 | `getByText(/서비스/i)` — 2개 이상 매칭 | `getByRole('link', { name: '서비스 신청하기' })` 등 정확한 name |

**원칙**: 가능하면 `getByRole` + `name`(접근성 이름). 정확히 하나만 매칭되도록 `exact: true` 또는 고유한 placeholder/label 사용. **헤더 SelectBox(`combobox`)** 는 옵션 패널이 Portal **`dialog`** 안에 붙으므로 `page.getByRole('dialog').getByRole('option')` 패턴을 쓴다(`org-switch.spec.ts`).

### 7.6 대기 패턴 (waitForTimeout 금지)

`page.waitForTimeout(N)` 고정 대기는 CI 타이밍에 따라 false negative 또는 불필요한 낭비를 유발한다. **이벤트 구동 대기**를 사용한다.

| 상황 | ❌ 금지 | ✅ 권장 |
|------|---------|---------|
| API 응답 확인 | `await page.waitForTimeout(3000)` | `await page.waitForResponse(resp => resp.url().includes('/endpoint'), { timeout: 15_000 }).catch(() => null)` |
| 폼 상태 변경 후 단언 | `await page.waitForTimeout(300)` → `expect(btn).toBeEnabled()` | `await expect(btn).toBeEnabled()` (Playwright 자동 retry) |
| 요소 노출 대기 | `await page.waitForTimeout(2000)` | `await expect(locator).toBeVisible({ timeout: 10_000 })` |
| URL 변경 대기 | `await page.waitForTimeout(3000)` | `await page.waitForURL(pattern, { timeout: 10_000 }).catch(() => {})` |
| 클릭 후 데이터 로드 | `await page.waitForTimeout(1500)` | `await page.waitForResponse(resp => resp.url().includes('/api'), { timeout: 10_000 }).catch(() => null)` |

**`waitForResponse` 병렬 패턴** (goto 이전에 promise 설정):

```ts
// ✅ goto 전에 promise 등록 — 응답을 놓치지 않음
const responsePromise = page.waitForResponse(
  (resp) => resp.url().includes('/event/getEventList') && resp.status() === 200,
  { timeout: 15_000 }
).catch(() => null)

await page.goto('/event/list')
const resp = await responsePromise
if (resp) {
  const json = await resp.json().catch(() => null)
  // 응답 검증
}
```

**예외**: 특정 타이밍 윈도우를 검증하는 테스트(예: auth-smoke의 `checkAndMarkAuthErrorUi` 3.5s 창)는 대신 해당 상태가 완료됐음을 나타내는 DOM 이벤트(로그인 폼 활성화 등)로 대기한다.

### 7.7 환경·테스트 데이터

- **실서버 연동**: `.env` / `.env.local`의 `VITE_API_BASE_URL`을 실서버 주소로 설정. E2E용 전용 테스트 계정이 필요할 수 있음.
- **E2E 비밀번호·이메일**: `E2E_PASSWORD`(필수)와 **`E2E_EMAIL_*`(권한별 계정·`E2E_ADMIN_EMAIL`·`E2E_MULTI_CLIENT_EMAIL` 등)** 는 **쉘** 또는 **`webAdmin/e2e/.env.local`** — `playwright.config.ts`가 로드(`*.local` gitignore). **`e2eCredentials.ts`에는 이메일 기본값을 두지 않으므로**, 서버 연동 E2E는 env 미설정 시 곧바로 실패·누락이 드러난다. **실제 값(비밀번호·이메일)은 커밋하지 말고** 팀·CI 시크릿에 둔다.
- **CI**: `playwright.config.ts`의 `webServer`로 dev 서버 자동 기동·`reuseExistingServer` 동작은 파일 주석 참고.

### 7.8 CI 자동화 현황 (E2E)

**E2E는 CI 자동 실행 대상이 아니다.** `verify_admin` 잡(`lint + type-check + test:run`)은 단위 테스트만 포함하며 E2E는 포함되지 않는다.

이유:
1. E2E는 실행 중인 앱(`localhost:8001`)과 실 백엔드 서버가 필요 — runner 환경에서 별도 셋업이 필요하다.
2. `E2E_PASSWORD` 등 시크릿 변수 미설정 시 password 필요 스펙이 전부 skip되어 CI 신뢰도가 저하된다.
3. 서버 상태·테스트 데이터에 따라 간헐 실패가 발생하여 MR 머지 차단에 부적합하다.

**대신 `e2e_admin` 잡을 수동 트리거(`when: manual`)로 제공한다.** GitLab 파이프라인 UI에서 필요 시 실행한다. 필요 CI/CD 시크릿 변수 목록은 `.gitlab-ci.yml`의 `e2e_admin` 잡 주석을 참고한다.

권장 E2E 실행 시점:
- API 계약 변경(초대·객실·조직 등) 후 회귀 검증
- 인증·조직 전환·마스킹 등 복합 플로우 변경 후
- 릴리즈 브랜치 컷 전 최종 검증

---

## 8. 요약

| 항목 | 내용 |
|------|------|
| **단위 테스트** | `pnpm test` (watch), `pnpm test:run` (1회) — **119** 스위트 · **892** 케이스 (`fe/webAdmin/package.json` · `jest --runInBand`) |
| **E2E 테스트** | 앱(`:8001`) 기동 후 `pnpm e2e` (fe 루트) 또는 webAdmin에서 동일. spec **33**파일 (chromium). **실행 및 결과:** `pnpm e2e` (§7.3.1 참고). 스펙 TS만: `pnpm type-check:e2e` 또는 루트 `pnpm type-check:admin:e2e` |
| **파일** | `src/**/*.{test,spec}.{ts,tsx}`, `e2e/*.spec.ts` |
| **첫 예제** | `src/shared/lib/utils.test.ts` |
| **문법** | `describe` / `it` / `expect`, `jest.fn()` / `jest.mock()` |
| **React** | `render`, `screen`, `getByRole` / `getByText` |

### 참고 문서

- [Jest 공식 문서](https://jestjs.io/docs/getting-started)
- [React Testing Library](https://testing-library.com/docs/react-testing-library/intro/)
- [Testing Library 쿼리 우선순위](https://testing-library.com/docs/queries/about/#priority)
- [Playwright 공식 문서](https://playwright.dev/docs/intro)
