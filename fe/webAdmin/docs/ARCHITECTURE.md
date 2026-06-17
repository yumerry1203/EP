# webAdmin 아키텍처 가이드

**코드 정본**: `fe/webAdmin/src` 트리·`routes/*.tsx`. 세부는 저장소 소스가 우선.

---

## 1. 문서 목적

이 문서는 `fe/webAdmin` 프로젝트의 **파일 배치·import·의존성 규칙**을 명시한 팀 표준입니다.
신규 개발자 온보딩, PR 리뷰, 아키텍처 논의의 기준으로 사용합니다.

채택 아키텍처: **Modified FSD (Feature-Sliced Design) + 도메인 네스팅**
- FSD의 레이어 단방향 의존성·entities/features 역할 분리 유지
- `features/` 내부는 사이드바 1-depth(행사관리·운영관리) 기준으로 도메인 계층화

---

## 2. 핵심 규칙 (반드시 지킬 것)

> 아래 17가지는 ESLint 또는 PR 리뷰에서 **즉시 차단**되는 규칙입니다.

| # | 규칙 | 근거 |
|---|------|------|
| 1 | **레이어 단방향 의존성** `routes → widgets → features → entities → shared` | FSD 기본 원칙 |
| 2 | **entities는 read-only** — 생성·수정·삭제는 반드시 features에서 | 책임 분리 |
| 3 | **features·entities·webAdmin `shared/`·`widgets/`에 배럴(`index.ts` 재export) 금지** — 직접 파일 경로로 import. **`export { x } from '…'` / `export type { x } from '…'` 재export도 동일 금지** (features/entities). 소비처는 `@/shared/types`, `@repo/api` 등 **원본 모듈에서 직접** import. shared UI·훅·검증은 §「shared」·§4.1 | 순환 참조·중복 진입점 방지 |
| 4 | **`api/` 폴더 생성 금지** — API 함수는 `@repo/api/*`에서 직접 import | 레포 규약 |
| 5 | **도메인 루트 = 공개 API** — 형제 서브도메인 간 직접 import 금지 | ESLint 강제 |
| 6 | **shared에 도메인 지식 금지** — `Company`, `Event` 같은 도메인 용어 사용 불가 | 재사용성 |
| 7 | **entities 간 cross-import 금지** — 공유 타입은 `shared/types/`로 | ESLint 강제 |
| 8 | **제출·에러 처리는 feature·entity 루트 훅에서**（flat — `model/`·`hooks/` 서브폴더 없음）— UI는 핸들러만 호출 | 관심사 분리 |
| 9 | **미사용 변수는 `_` 접두사** (`_e`, `_data`) — `void expr`로 억제하지 않음 | ESLint `no-unused-vars` 패턴 |
| 10 | **`@repo/api/types`는 `import type`으로만** — 런타임 값 아닌 타입만 | 번들 최적화 |
| 11 | **routes는 최소 orchestration만** — 라우트 파라미터 파싱·가드·레이아웃 조합만. 비즈니스 fetch·mutation·폼 상태는 features/entities/widgets로 위임 | 책임 분리 |
| 12 | **commonCodeStore 직접 접근 금지** — 소비자는 `@repo/common-code`의 `useCodeList` 훅 우선 사용. store 직접 접근(`useCommonCodeStore`)은 provider · bootstrap · 코드 갱신(setCodeType) 계층에서만. **예외(문서화)**: `shared/components/data-grid.tsx`는 `readFormat` 공통코드 치환을 위해 store를 구독 — [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) §7 · 아래「DataGrid」절. `features/company/hrCode/useSaveHrCode.ts`는 HR 코드 저장 후 `@repo/common-code`의 `refresh()`(공통코드 서버 재조회)로 스토어를 서버 기준 갱신 — 신규 항목 서버 codeId 까지 정확 반영(낙관적 setCodeType 미사용) | 횡단 관심사 캡슐화 |
| 13 | **15+ 파일 도메인은 sub-feature 분리** (분리 적합 시) — implicit shared (root file), master at root | §2.B |
| 14 | **sub-feature 간 형제 직접 import 금지** — 공유는 sub-domain root(계약) 또는 `_shared/<cluster>/`(구현물)로 승격. 승격은 **진짜 cross**(sub-feature 간 직접 import 필요)만 — assembly 조립 대상은 각 sub-feature 소유 | ESLint 강제 (§2.B 룰 5·6) |
| 15 | **queryKey factory** — 도메인 root `queryKeys.ts` 에 `<camelCaseDomain>Keys` + **`invalidate*Queries`(공통 무효화)** + 선택적 `useInvalidate<Domain>` | §2.B |
| 16 | **테스트 co-location** — `__tests__/` 폴더 금지, 소스 옆 `*.test.{ts,tsx}` | §2.B |
| 17 | **Cross-domain UI/유틸 → entities** — features 간 공유는 `entities/<domain>/`. props injection 패턴 폐기 | §2.B, FSD 정방향 |

### 2.1 규칙 8 보완: 제출·에러 — 이상형과 예외

**이상형**: 폼 제출·클라이언트 검증·API `mutate`·필드/토스트 에러 처리는 **`useLogin` 등 feature·entity 루트 훅**에 둔다(`model/` 서브폴더 없이 **flat**). UI 컴포넌트는 `onSubmit` 핸들러만 연결한다.

예: 행사 등록/수정 팝업은 `features/event/event-list/form/useEventCreateEditForm.ts` 에서 검증 스키마·react-hook-form·mutation을 묶고, `form/ui/EventCreateEditPopup.tsx` 가 조합 책임을 진다 (`EventListContent.tsx` 는 열림/닫힘·목록만).

**mutation 헬퍼 패턴**: 동일한 try/catch-alert 구조가 한 sub-domain에서 여러 훅에 반복되면 **sub-domain root implicit shared** 파일(예: `features/event/member/runWithAlert.ts`)로 추출한다. 단일 파일·단일 훅에만 쓰이면 파일 내부 비export 헬퍼로 둔다. **쿼리 무효화**는 여러 뮤테이션·서브 기능에서 같은 키 집합을 쓰면 해당 도메인 루트 `features/.../queryKeys.ts`의 `invalidate*` 비동기 함수로 올린다(`shared/lib` 승격은 여전히 도메인 무관 재사용일 때만 검토).

```typescript
// 사용부 — 반복 try/catch를 1줄로 (무효화는 도메인 queryKeys 헬퍼 사용)
// 헬퍼 구현 정본: features/event/member/runWithAlert.ts (try/catch + 성공 alert, 실패 시 false — 에러 alert는 MutationCache.onError 전역)
const bulkChangeStatus = useCallback(
  (data: EventParticipantBulkStatusRequestV1): Promise<boolean> =>
    runWithAlert(
      async () => {
        await mutateAsync(data)
        await invalidateMemberQueriesForEvent(queryClient, data.eventCode)
      },
      alert,
      { successMsg: '참가 상태 변경이 완료되었습니다.' }
    ),
  [mutateAsync, alert, queryClient]
)
```

`shared/lib` 승격 기준: 도메인 지식 없이 **여러 feature 파일**에서 재사용된다면 승격을 검토한다. 단일 파일 내에서만 반복되는 경우는 해당 파일에 두는 것이 적절하다.

### 2.B Sub-feature + Implicit Shared (큰 도메인 내부 구조)

> **정본**: `webAdmin/src/features/**` 실제 배치와 본 절.

도메인 총 파일 수 ≥ **15** AND sub-feature 분리 적합 시, 도메인 내부를 use-case 단위 sub-feature 폴더로 분리한다. 미만이면 flat 유지.

#### 구조

```
features/<domain>/<sub-domain>/        ← e.g., event/schedule
├── queryKeys.ts                       ← factory + invalidate*Queries + useInvalidate<Domain> (root)
├── types.ts                            ← root file = implicit shared
├── constants.ts·utils.ts·*.utils.ts    ← root = implicit shared
├── <Master>.tsx                        ← master orchestrator at root (assembly point)
├── <CrossSubFeatureUI>.tsx             ← cross-sub-feature 컴포넌트 at root
├── *.test.ts                           ← test co-location
├── _mock/                              ← 도메인 공통 mock (root 옆, 선택적)
├── _shared/<cluster>/                  ← 진짜 cross 공유 "구현물" 클러스터 (룰 6, root 비대 시)
├── <use-case-a>/                       ← sub-feature (격리)
│   ├── use*.ts·*.utils.ts·*.test.ts
│   └── ui/
│       ├── <Page>.tsx·<Page>.test.tsx
│       └── popup/<Modal>.tsx
└── <use-case-b>/, <use-case-c>/
```

#### 룰 6가지

| # | 룰 |
|---|---|
| 1 | **sub-domain root file 은 그 도메인의 implicit shared** — 모든 sub-feature 가 import 가능 |
| 2 | **Master / cross-sub-feature 컴포넌트는 sub-domain root** — sub-feature 들을 자유 import (assembly point) |
| 3 | **sub-feature 간 형제 직접 import 금지** — 공유가 필요하면 root 또는 `_shared/` 로 승격 (ESLint 강제) |
| 4 | **queryKey factory** — 도메인 root `queryKeys.ts` 에 `<camelCaseDomain>Keys` + **`invalidate*Queries` 비동기 함수**(여러 mutation 공통 무효화) + 선택적 `useInvalidate<Domain>` |
| 5 | **승격 전 질문** — root/`_shared` 승격은 **sub-feature 간 직접 import 가 필요할 때만**(진짜 cross). assembly(root master)가 조립하는 모달·훅은 가짜 cross — 룰 2 에 의해 root 가 자유 import 하므로 **각 sub-feature 소유로 둔다** |
| 6 | **root 파일(테스트 제외) > 12 = 분해 트리거** — root 허용은 **계약**(types·constants·queryKeys·도메인 utils) + **assembly**(2~3개) + **cross-sub-feature UI**(룰 2)만. 진짜 cross 공유 **구현물**(UI·훅 묶음)은 **`_shared/<cluster>/`** 로 내린다. ESLint: 모든 sub-feature → `_shared/**` import 허용, **`_shared` → sub-feature 역방향 금지** (`SHARED_CLUSTER_REVERSE_BAN`) |

#### Cross-domain 자원 — entities 우선, 횡단 구현물은 `features/process/`

features 간 공유되는 UI/유틸은 `entities/<domain>/` 로 이전 (FSD 정방향). props injection 패턴 폐기.

예: `entities/event/ui/SelectEventPopup.tsx` (이전 `features/event/SelectEventPopup.tsx`).

Cross-domain 컴포넌트 추가 룰:
- 읽기·선택 UI (mutation 없음) → `entities/<domain>/ui/`
- **mutation·orchestration 포함 + 2개 이상 도메인이 같은 구현물 필요** → **`features/process/<name>/`** (도메인 횡단 프로세스 tier)
- 단일 도메인 안의 공유는 §2.B 룰 5·6 (root 계약 / `_shared/<cluster>/`) — process 승격도 룰 5 동일(**진짜 횡단**일 때만, 한 도메인이 조립에 쓰는 것은 그 도메인 소유)

`features/process/` 룰 (ESLint 강제):
- process → 도메인 features import ❌ (역방향 의존 금지 — entities·shared 만 사용, 도메인 타입이 필요하면 주입)
- 모든 도메인 features·routes → process import ✅
- 승격 경로: sub-feature → `_shared/<cluster>/`(도메인 내) → `features/process/`(도메인 횡단) — 각 단계는 실제 소비처가 생길 때만

#### 테스트 컨벤션

- 소스 옆 co-location (`__tests__/` 폴더 금지)
- mock 경로: 같은 sub-feature 안 sibling 은 `./xxx`, root 는 `../xxx`, 다른 sub-feature 는 형제 직접 import 금지 (mock 위해 필요시 `**/*.test.{ts,tsx}` 룰 예외 적용됨)

#### 명명 컨벤션

| 패턴 | 용도 |
|---|---|
| `use<Name>.ts(x)` | 훅 |
| `*.utils.ts` | 순수 함수 (`*.helpers.ts` 사용 안 함) |
| `*.mock.ts` | mock (`<entity>.mock.ts` 형태) |
| `*.test.ts(x)` | 테스트 — 소스 옆 |
| `queryKeys.ts` | factory + invalidate |
| `types.ts`·`constants.ts`·`validation.ts` | 타입·상수·zod 스키마 |
| `<Name>Modal.tsx`·`<Name>Form.tsx`·`<Name>Page.tsx` | UI 역할 접미사 |
| `<Name>Store.ts` | Zustand store |

#### Store 위치

- sub-feature 분리 도메인: `<sub-domain>/<name>Store.ts` (root, implicit shared)
- flat 도메인: `<domain>/<name>Store.ts` (root)
- 횡단 (FSD): `shared/stores/`

---

## 2.C 설계 결정 배경 (Design Rationale)

> 각 규칙의 트레이드오프(왜 이렇게 설계했나)는 [`.claude/knowledge/webadmin.md` §설계 결정 배경](../../.claude/knowledge/webadmin.md)에 둔다 — MR 리뷰·인수인계 참조용.

---

## 3. FSD 레이어 가이드

### 레이어 한눈에 보기

```
src/
├── app/          # 프로바이더·초기화
├── routes/       # 페이지·라우팅
├── widgets/      # 레이아웃·가드·복합 블록
├── features/     # 비즈니스 액션 (도메인 네스팅)
├── entities/     # 도메인 모델·read-only 조회
└── shared/       # 범용 코드 (도메인 지식 없음)
```

### 도메인 네스팅 구조 (features)

```
features/
  event/                    ← 도메인 루트 (공개 API — cross-domain import 허용)
    SelectEvent.tsx          ← 하위 서브도메인 전체 공유
    event-list/              ← 서브도메인 (비공개)
    schedule/                ← 서브도메인 (비공개)
    member/                  ← 서브도메인 (비공개)
    room/                    ← 서브도메인 (RoomAssignmentPage.tsx 구현됨)
    transport/               ← 서브도메인
  company/                   ← 도메인 루트 (공개 API)
    company-list/
    group/
    orgnz/
    hrCode/
  auth/                      ← sub-feature 분리 (login·signup·find·result·logout·terms-reagree)
  account/                   ← 독립 feature (flat)
```

#### 도메인 루트 Public API 규칙

`features/[domain]/` 루트는 해당 도메인의 **공개 진입점(public surface)**이다. 루트에 올라온 파일은 외부 소비를 감수하는 **공개 계약(contract)**으로 간주한다.

**루트에 허용:**
- 하위 서브도메인 전체가 공유하는 UI (예: `SelectEvent.tsx`). 단, cross-domain 공유가 필요하면 `entities/<domain>/ui/`로 이전 (예: `SelectEventPopup` → `entities/event/ui/SelectEventPopup.tsx`)
- 도메인 공용 타입·상수 (예: `eventRouteSearch.ts`, `participantFilter.ts`). 크로스 도메인에서도 쓰이는 행사 검색 필터 키·옵션은 `entities/event/eventStatusFilter.ts` · `entities/event/useEventStatusCheckbox.ts`
- 여러 서브도메인을 조합하는 orchestration 훅

**루트에 금지:**
- 특정 서브도메인 전용 구현
- 특정 화면에서만 쓰는 임시 UI·form·list
- mock, 테스트 데이터, 일회성 유틸
- 외부 소비 의도가 없는 private modal

> 두 서브도메인에서 재사용된다고 바로 루트로 올리지 않는다. **"도메인 전체의 공개 개념인가?"**를 먼저 검토한다.

#### 서브도메인 Private 규칙

`features/[domain]/[subdomain]/**`는 기본적으로 **private implementation**이다.
- 형제 서브도메인 간 직접 import 금지
- 타 도메인에서 직접 import 금지
- 외부 공유가 필요하면 **도메인 루트로 승격**

### import 허용/금지 요약

| 방향 | 허용 |
|------|------|
| `features/event/schedule` → `features/event/schedule/types.ts` (자기 서브도메인) | ✅ |
| `features/event/schedule/ScheduleList` → `@/features/event/SelectEvent` (absolute — 자식 서브도메인 → **동일 도메인 루트**) | ✅ — `features/event/member/MemberManage`도 `../SelectEvent`(relative) |
| `features/company/group/MemberList` → `@/entities/event/ui/SelectEventPopup` (cross-domain entities) | ✅ — features→entities 방향이므로 허용 |
| `features/event/SelectEvent` → `@/entities/event/ui/SelectEventPopup` (동일 도메인이지만 entities 레이어) | ✅ — features→entities 방향 |
| `features/company/group` → `entities/event/eventStatusFilter` (타입·상수 — `useMemberListModals` 등) | ✅ |
| `features/mypage` → `@repo/common-code` `useCodeList('ROLE')` (공통코드 직접 사용) | ✅ |
| `features/mypage` → `features/company/group/**` (타 도메인 → 타 도메인 **서브도메인** 직접 참조) | ❌ |
| `features/event/schedule` → `features/event/member/` (형제 서브도메인) | ❌ |
| `features/company/group` → `features/event/schedule/**` (타 도메인 서브도메인) | ❌ |
| `features/event/transport` → `entities/company/orgnz/useOrgnzList` (크로스 도메인 **entities 조회 훅**) | ✅ — 아래 정책 참고 |
| `features/event/transport` → `entities/auth/store` (크로스 도메인 **entities store mutation**) | ❌ |
| `features/event` → `entities/event/store.setSelectedEvent()` (동일 도메인 store mutation) | ✅ — `useEventSelectionFromSearch`가 search → store 단방향 hydrate (도메인 정책 훅) |
| `features/auth` → `entities/auth/store.clearAuth()` 등 (동일 도메인 auth store mutation) | ✅ — `useLogin`·`useAuthMutationRunner` 등 auth 도메인 훅이 인증 상태를 직접 초기화·설정. 크로스 도메인 아님 |
| `features/` → `widgets/` (하위→상위) | ❌ |
| `entities/A` → `entities/B` (cross-entity) | ❌ |

#### features → entities 크로스 도메인 import 정책

FSD 레이어 방향(features → entities)은 항상 올바르다. 크로스 도메인이어도 **entities의 read-only 자원**은 직접 import 허용한다.

| 대상 | 허용 | 예시 |
|------|------|------|
| `useQuery` 기반 조회 훅 | ✅ | `entities/company/orgnz/useOrgnzList` |
| 타입 / interface | ✅ | `entities/event/types` |
| 순수 포맷 함수 / mapper | ✅ | `entities/company/orgnz/orgnzMappers` |
| 크로스 도메인 Zustand store **읽기(read selector)** | ✅ | `features/event/member/useMemberManagePage` → `entities/auth/store`의 `s.currentClient?.clientNo` selector |
| 크로스 도메인 Zustand store mutation | ❌ | `features/event/transport` → `entities/auth/store.setAuth` |
| 동일 도메인 store mutation (도메인 정책 훅) | ✅ 조건부 | `features/event/useEventSelectionFromSearch` → `entities/event/store.setSelectedEvent()` — search → store 단방향 hydrate 담당, 도메인 정책 훅으로 명시적 허용 |

> **근거**: entities는 ARCHITECTURE §규칙 2에 따라 read-only 레이어다. 조회 훅·타입·포맷 함수는 사이드이펙트가 없으므로 크로스 도메인 의존이 안전하다. store mutation은 상태 변경 부작용이 있으므로 같은 도메인 내에서만 접근한다.
>
> **store 읽기(selector) vs 뮤테이션 구분**: `useAuthStore((s) => s.xxx)` 같은 selector 구독은 사이드이펙트가 없으므로 크로스 도메인이어도 허용. `store.setAuth()` 같은 뮤테이션 호출만 금지.
>
> **route와의 관계**: 이 정책으로 route에서 크로스 도메인 entities 데이터를 fetch하여 prop drilling할 필요가 없어진다. route는 features/widgets 조합과 라우트 파라미터 파싱에 집중한다.

> **자식 서브도메인 → 동일 도메인 루트** import는 허용된다. 예: `features/event/schedule/ScheduleList.tsx`가 `@/features/event/SelectEvent`(절대경로)로, `features/event/member/MemberManage.tsx`가 `../SelectEvent`(상대경로)로 도메인 루트 컴포넌트를 import. 금지되는 것은 **형제 서브도메인 직접 import**(예: `schedule → member`)와 **타 도메인의 서브도메인 직접 참조**(예: `mypage → company/group/**`)이다.

### 레이어별 핵심 규칙

#### shared

- `primitives/` — Radix headless 원본. **features 직접 import 금지.** 스타일·비즈니스 로직 없음
- `ui/` — primitives를 래핑한 디자인 시스템. **배럴 없음** — `@/shared/ui/button` 등 소스 파일 경로로 import
- `components/` — 프로젝트 전용 로직 포함 컴포넌트 (DataGrid, AlertProvider, SingleComplete 등). `entities` 참조 불가. **배럴 없음** — `@/shared/components/data-grid` 등 구체 경로
- `lib/` · `hooks/` — 순수 함수·공통 훅. **배럴 없음** — `@/shared/lib/format`, `@/shared/hooks/useAlert` 등 구체 경로. `lib/validation/` 도 도메인 파일(`auth.ts` 등)에서 직접 import
- `stores/` — 횡단 관심사 Zustand 스토어 (accountRecoveryStore 등)
  - **공통코드 store는 `@repo/common-code` 패키지로 분리**되어 있다 (webAdmin · appUser 공유). store 본체는 `useCommonCodeStore`, 소비자는 `@repo/common-code` 의 `useCodeList` 훅을 우선 사용한다.
  - 도메인 의미가 있는 래퍼 훅도 허용. 단순 옵션 변환은 `useCodeList('CODE_TYPE')` 직접 사용 권장.
  - `useCommonCodeStore` 직접 접근은 provider · bootstrap · 동기화 액션(`setCodeType`) 계층에서만 허용
- `constants/entity-domains.js` — ESLint에서 import하는 entities 도메인 목록

#### entities

> **entities는 "비즈니스 객체를 읽고 표현하는 레이어"다.**
>
> - 허용: 조회 훅, 읽기 전용 selector, 타입, 포맷된 표시 UI
> - 금지: mutation, 사용자 액션 오케스트레이션, alert·confirm, workflow 분기

- `ui/` — 읽기 전용 렌더링만. `useAlert` 등 비즈니스 로직 사용 금지
- 훅·타입은 entity root에 flat 배치 (`model/` 폴더 없음)
- `api/` 폴더 없음 — `@repo/api/*` 직접 import
- **예외(문서화)**: `entities/auth/useGetMe.ts`는 `getUserContext` 실패 시 `useAlertStore.getState().showAlert()`로 사용자에게 에러를 알린다. 조회 훅 내부의 방어적 알림이므로 entities read-only 원칙의 의도적 우회로 허용한다
- **예외(문서화)**: `app/providers/AuthInit.tsx`·`app/providers/NotificationInit.tsx`는 `entities/auth/store`의 `clearAuth()`·`setState()`를 직접 호출한다. `app` 레이어는 FSD 최상위이므로 레이어 방향(app → entities)은 올바르며, 다탭 병합·하이드레이션 동기화는 `app` 레이어의 인프라 책임이다. webAdmin/CLAUDE.md 「인증/토큰 아키텍처」가 정본 설계.

```tsx
// ✅ Good: 비즈니스 로직을 콜백 prop으로 위임
interface OrgnzCardProps {
  orgnz: OrgnzInfo
  onDeclineInvite?: () => void  // features 훅의 핸들러를 prop으로 받음
}
export const OrgnzCard = ({ orgnz, onDeclineInvite }: OrgnzCardProps) => (
  <Card>
    <p>{orgnz.orgnzName}</p>
    <Button onClick={onDeclineInvite}>초대 거절</Button>
  </Card>
)
```

#### features

> **features는 "사용자 의도를 시스템 액션으로 바꾸는 레이어"다.**
>
> - 허용: submit·mutation·invalidate, 폼 로직, confirm·alert, use case orchestration, entities 읽기 모델 소비
> - 금지: 전역 공통 UI primitive 정의, 엔티티 읽기 모델 자체의 정의, 레이아웃·페이지 배치 책임

- `ui/` — 비즈니스 로직 포함. 팝업이 많은 feature는 `ui/popup/` 서브폴더 허용
- 훅·타입·스토어는 feature root에 flat 배치 (`model/` `hooks/` 폴더 없음)
- `api/` 폴더 없음 — `@repo/api/*` 직접 import
- **entities import 허용**: features는 entities의 조회 훅·타입·읽기 전용 모델을 import할 수 있다. 단, entities의 책임(읽기 전용 모델링)을 침범하지 않는다 — 생성·수정·삭제·유즈케이스 조합은 features 담당
- 모달 상태 — 단일 discriminated union state 권장: `ModalState = { type: 'add' } | { type: 'edit', id } | null`

```tsx
// ✅ Good: 훅이 핸들러 반환 → UI는 호출만 (에러 alert는 MutationCache.onError 전역 핸들러)
export const useLogin = () => {
  const mutation = useMutation({
    mutationFn: login,
    meta: { silent: true },   // auth는 DEVICE_CONFLICT 등 특수 에러를 직접 처리
  })
  const handleLogin = async (data: LoginRequest) => {
    try {
      await mutation.mutateAsync(data)
    } catch (error) {
      // DEVICE_CONFLICT 등 특수 에러 분기 처리
    }
  }
  return { handleLogin, isPending: mutation.isPending }
}

// ✅ Good: UI는 핸들러만 호출
export const LoginForm = () => {
  const { handleLogin, isPending } = useLogin()
  const form = useForm({ defaultValues: { email: '', password: '' } })
  return <form onSubmit={form.handleSubmit(handleLogin)}>...</form>
}
```

#### widgets

widgets는 **"화면 배치 단위"의 독립 블록**이다. feature 내부 세부 기능 UI를 수용하는 레이어가 아니다.

- **widgets인 것**: 레이아웃 블록, 헤더·사이드바·푸터, 페이지 수준 조합 블록, 독립 배치 가능한 큰 화면 섹션, 인증 가드
- **widgets가 아닌 것**: 특정 feature 부분 UI, 한 페이지에서만 쓰는 검색 영역, 특정 도메인 리스트 툴바, 특정 CRUD 패널 → 이런 것들은 `features/[domain]/ui/`에 배치
- 레이아웃: `AdminLayout`, `AuthLayout`, `MobileWebviewLayout`
- `AuthLayout` props: `scrollable?: boolean` (false=고정 뷰포트, true=긴 폼용 스크롤)
- **배럴 없음** — 레이아웃은 `@/widgets/layout/AdminLayout` 등 **파일 경로**로 import

---

## 4. 파일·로직 배치 기준 (결정표)

> "이 코드를 어디에 넣어야 할까?" — 아래 표를 순서대로 확인하세요.

| 코드 종류 | 레이어 | 경로 예시 |
|-----------|--------|-----------|
| 범용 버튼·입력·스타일 (도메인 없음) | `shared/ui` | `button.tsx`, `input.tsx` |
| Radix headless 래퍼 (스타일 없음) | `shared/primitives` | `dialog.tsx`, `popover.tsx` |
| 프로젝트 전용 로직 컴포넌트 | `shared/components` | `DataGrid`, `AlertProvider` |
| 공통 유틸·순수 함수 | `shared/lib` | `format.ts`(날짜·숫자·전화·날짜 조작 포함)·`utils.ts`(cn 등)·`fieldErrorUtils.ts`(RHF 필드 에러) 등 — **파일 단위 직접 import**, 배럴 없음. 도메인 DTO 파생 함수는 entities 승격 (규칙 6) |
| **폼 검증 스키마** (Zod) | `shared/lib/validation/` | `auth.ts`, `company.ts` — 필드 구조 선언. 도메인 필드명 포함 허용. 단, 여러 레이어에서 공유할 때만 (단일 feature 전용이면 해당 feature에 배치) |
| 공통 훅 (비도메인·여러 feature 공유) | `shared/hooks` | `useAlert.tsx`, `useMobileAuthFlow.ts` |
| 공유 타입 (도메인 무관·여러 레이어 공유) | `shared/types` | `mobileAuth.ts` |
| 횡단 관심사 store | `shared/stores` | `accountRecoveryStore.ts` (※ 공통코드는 `@repo/common-code` 패키지) |
| 여러 도메인이 공유하는 상수 | `shared/constants` | `pagination.ts` (`DEFAULT_PAGE_SIZE=10`, `MAX_PAGE_SIZE=100`, `PAGE_SIZE_OPTIONS`: 10·15·30·50·100 — 페이지 크기 SelectBox·초기값 SSOT) |
| 도메인 읽기 전용 훅 | `entities/[domain]/` | `useGetMe.ts` |
| **도메인 queryKey 상수** | `entities/[domain]/` | 조회 훅 파일에 인라인 export |
| 도메인 읽기 전용 UI | `entities/[domain]/ui/` | `UserCard.tsx` |
| 도메인 타입 (여러 features 공유) | `entities/[domain]/types.ts` | `types.ts` |
| 비즈니스 액션 훅 | `features/[domain]/` | `useLogin.ts` |
| 비즈니스 UI (로직 포함) | `features/[domain]/ui/` | `LoginForm.tsx` |
| 특정 feature 전용 타입 | `features/[domain]/types.ts` | `types.ts` |
| 도메인 공유 UI·타입 (서브도메인 참조용) | `features/[domain]/` 루트 | `SelectEvent.tsx` (cross-domain 공유는 `entities/<domain>/ui/`로 이전 — `SelectEventPopup` 예시) |
| 레이아웃·가드·복합 블록 | `widgets/` | `AdminLayout.tsx` |
| 페이지 컴포넌트 | `routes/` | `index.tsx` |
| 앱 초기화·프로바이더 | `app/` | `QueryProvider.tsx` |

**결정 질문 순서:**
1. 도메인 지식(Event, Company 등)이 필요한가? → Yes: entities/features. No: shared
2. 데이터를 읽기만 하는가, 변경도 하는가? → 읽기: entities, 변경: features
3. 여러 feature에서 쓰이는가, 하나의 feature에서만? → 여러: entities/shared, 하나: 해당 feature
4. 도메인이 다른 feature와 공유해야 하는 파일인가? → Yes: 도메인 루트에 배치

### shared 승격 기준

아래 조건을 **모두** 만족할 때만 `shared/`로 이동한다:

1. 특정 도메인 용어를 몰라도 동작한다
2. 여러 도메인에서 의미가 변하지 않는다 (도메인 무관)
3. 현재 프로젝트의 업무 규칙에 종속되지 않는다

```
✅ shared 가능: Button, Dialog, format.ts, fieldErrorUtils
❌ shared 불가: SelectEventPopup, MemberInvitePopup, ClientPermissionBadge
```

> 두 군데에서 쓰인다고 바로 shared로 올리지 않는다. 도메인 공유는 **도메인 루트**가 담당한다.

### 4.1 `shared/ui`와 `shared/components` (소스·import 규약)

| 구분 | 위치 | import 예 |
|------|------|-----------|
| **프리미티브·디자인 토큰 래퍼** (Button, Input, Dialog, Card, shadcn 스타일) | `shared/ui/*.tsx` | `@/shared/ui/button`, `@/shared/ui/dialog` … (**폴더 배럴·`index.ts` 없음**) |
| **조합·로직 컴포넌트** (DataGrid, SingleComplete, TreeMultiSelect, Combobox, DatePicker, …) | `shared/components/*.tsx` | `@/shared/components/data-grid`, `@/shared/components/combobox` … |

- **레이어 승격**: 복잡한 입력·그리드 등은 분석·리팩터링 과정에서 `shared/ui` → **`shared/components` 소스 이동**이 이뤄질 수 있다. 동작(기능)은 유지하고 **폴더·의존성 레이어만** 맞추는 것이 목적이다.
- **동일 심볼이라도 출처가 다를 수 있음**: 예) `SelectBox`는 `shared/components/combobox.tsx`, `Button`은 `shared/ui/button.tsx` — **각각 해당 파일에서 import**.
- **금지**: `@/shared/ui` · `@/shared/components`처럼 **디렉터리 배럴 경로**(존재하지 않음). Jest mock 도 실제 모듈 경로(`@/shared/hooks/useAlert` 등)를 쓴다.
- **shadcn CLI** (`components.json`): `components` / `ui` alias는 `@/shared/ui`를 가리킨다. Radix headless 원본(`shared/primitives`)은 `shared/ui` 래퍼를 통해서만 — features·widgets·entities에서 `@/shared/primitives` 직접 import는 ESLint `no-restricted-imports`로 차단.

---

## 5. 파일 구조 전체

> **디렉터리·서브도메인 레벨 + 설계 의도만.** 파일별 역할·동작 규칙의 정본은 **각 소스 파일 docblock**과 §8~§10 플로우·§11 anti-pattern·§13 부록 · [CLAUDE.md](../CLAUDE.md)(인증·mutation·도메인 네스팅·PII·알림) · [`.claude/knowledge/webadmin.md`](../../.claude/knowledge/webadmin.md)(queryKeys 2-tier·조직 스코핑·Lottie). 파일별 주석 전수 나열은 stale 위험·토큰 비대로 폐기.

```
src/
├── app/
│   ├── api/        # setupApi(디스크 RT·Web Locks·abort/epoch·clearTokens·onAuthError — §8·CLAUDE.md §인증 정본)
│   │               #  + setupPageViewTracker(라우트 onResolved → insertPageView 1회) + authResyncFromDisk(다탭 RT 레이스 병합)
│   ├── config/     # authProductScope
│   ├── providers/  # AuthInit·QueryProvider·CommonCodeProvider·MaskingSessionProvider·NotificationInit — 조합 순서는 index.tsx 정본
│   └── router/     # createRouter + guards(guestGuard·authenticatedLayoutGuard)
│
├── routes/         # 파일 = URL. __root.tsx = ErrorBoundary + SystemErrorPage 오버레이 + notFound/error 컴포넌트
│   ├── index.tsx(/ 로그인) · auth/(비인증 — find-*·reset-pw·select-id·result.$variant·terms-reagree·select-client(Step2)·sign-up*·invite-email·business-info)
│   ├── error/(403 · 404(temporary 전면) · network) · terms/PrivacyPolicyPage(공개 전면) · sms.tsx + sms/(SMS·카카오 공개 웹뷰 — attend·decline·terms)
│   └── _authenticated/   # pathless 레이아웃(인증 가드 + AdminLayout) — URL 은 자식 path 만
│       ├── company/ (list · detail · group/{list,detail} · orgnz/list · hrCode/list)
│       ├── event/   (list · schedule/list · member/list · room/list · transport/list)
│       └── terms/TermsOfServicePage(entities/terms SERVICE_USE 동일 소스) · mypage/(userinfo·password) · support/(notice)
│
├── widgets/        # layout(AdminLayout·AuthLayout(scrollable prop)·MobileWebviewLayout) · header · sidebar · footer
│
├── features/       # 도메인 네스팅·sub-feature 규칙은 §2.B·CLAUDE.md 정본
│   ├── auth/       # sub: find · login(applyAuthSession·useLogin·useSwitchClient·useAuthMutationRunner — §8) · logout · result(Lottie — knowledge §Lottie) · signup · terms-reagree
│   │               #  root implicit shared: refreshAuthContext · authSessionNavigation · inviteApiError(INVITE_* 분기 SSOT) · queryKeys · types
│   ├── account/ · mypage/ · client/ · notification/ · sms/    # flat 도메인
│   ├── masking/    # PII 해제 orchestration (cross-domain) — 파일·역할 표는 CLAUDE.md §PII · knowledge §PII 정본
│   ├── event/      # 루트: SelectEvent · EventSearchForm · eventRouteSearch · participantFilter · useEventSelectionFromSearch · eventSelectionHydration(+test) · useFreshOnRouteEnter(§10)
│   │   ├── event-list/  # form(등록·수정 스키마+test·훅·팝업) + list(목록 조회·행 액션)
│   │   ├── schedule/    # 최대 서브도메인 (§2.B 룰 6). root: 계약(types·constants·queryKeys·schedule.utils) + assembly(ScheduleList·ScheduleListModals·useScheduleListPage) + cross UI(OptionScheduleHeader·ParticipantInfoRow·ScheduleItem)
│   │   │                #  _shared: dual-panel(ParticipantDualPanel* 닫힘 리셋 effect — §11 · optionScheduleTargetModes 3모드 resolver — §10) / form-fields / option-view
│   │   │                #  sub: form / list / notice / option-schedule(세트·아이템 훅·Target 모달 — §10) / participant / share
│   │   ├── member/      # root: 계약(queryKeys invalidateMemberQueriesForEvent SSOT·runWithAlert §2.1·memberToggle.utils·memberListSearch) + assembly(MemberManage·MemberSearchForm·MemberListGrid·useMemberManagePage·useMemberPageState·useMemberManageUi)
│   │   │                #  sub: bulk / invite / unsigned(엑셀 다운로드 OWNER 만 targetClientNo — knowledge §조직 스코핑) / list(그리드 타입·선택) / search(스키마·상수·체크 상태머신) / uniform(단체복 설정 스키마·등록)
│   │   ├── room/        # root: RoomAssignmentPage(assembly — 날짜 피커 범위 §13 객실) · WorkspaceContainer(배정 취소 onRequestCancelAssignment 주입)
│   │   │                #  sub: auto-assign / cancel-assign / confirm-assign / excel-register(applyToAllStays=Y) / info-load(§13) / manual-assign / re-register
│   │   └── transport/   # root: TransportManage(assembly)·검색 폼·스키마 — sub: assignment(가상화 그리드 모달) / form / list
│   └── company/    # 루트: ServiceInfo · serviceStatus · useScopedOrgnzTree(OWNER=헤더 clientNo, 그 외 JWT — entities 크로스 import 방지)
│       ├── company-list/ · group/(root MemberList assembly·useMemberListPage + sub: delegation / invite / list)
│       └── orgnz/(root assembly·Columns + sub: excel / member-move / name-edit) · hrCode/(useSaveHrCode · hrCodeItemId — 신규 항목 임시 ID 규약)
│
├── entities/       # read-only 조회·타입·표시 UI (규칙 2). queryKey 는 조회 훅 파일에 인라인 export — knowledge §queryKeys 2-tier 정본
│   ├── auth/       # store · useGetMe(ME_QUERY_KEY + meQueryKey(authEpoch) 세션별 캐시 격리) · usePermissions · ui(ClientCard·UserCard·MobileAuthField 등)
│   ├── client/ · company/(group·hrCode·orgnz 조회 훅·orgnzMappers) · masking/(store — localStorage persist·크로스탭 동기화)
│   ├── event/      # store(useEventSelectionStore) · useGetEventList/Detail · 진행상태 canon · 검색 빌더·키워드 카테고리 · ui(EventList·SelectEventPopup 등)
│   │               #  member/(대시보드·참가자·단체복·미가입자 조회 + ui MemberList=순수 Display·콜백 prop) · room/(객실 조회 훅·유틸)
│   ├── notification/  # 목록 fetch · 캐시 구독 · useNotificationSSE · sseThinCatalog · sseForceLogout(+test) — CLAUDE.md §알림 정본
│   └── terms/      # 약관 목록·단건 조회 · sanitizeTermsHtml(DOMPurify) · [DEV] content 오버레이 + content/(약관 .html) · ui/(TermsContent·TermsAgreeItemCard·TermsDetailPopup 공유)
│
└── shared/         # 도메인 지식 금지 (규칙 6). 배럴 없음 — 파일 단위 import (§4.1)
    ├── config/(api·env·menu-config·query-client) · primitives/(Radix headless — 직접 import 금지, shared/ui 래퍼 경유)
    ├── components/ # DataGrid·SingleComplete·TreeMultiSelect·AlertProvider·SystemErrorPage 군·GooglePlaceInput·PlacePreviewCard 등 — 목록·API 정본은 COMPONENT-GUIDE
    ├── ui/         # button·input 계열(password·number·email·tel)·dialog·popup·tabs·pagination(1-based) + styles/(cva variants)
    ├── stores/     # accountRecoveryStore · systemErrorStore(globalThis 싱글톤 — Vite 청크 이중 로드 방어) ※ 공통코드 store 는 @repo/common-code
    ├── lib/        # format·utils·fieldErrorUtils·validation/·downloadBlob·classifySystemError·apiErrorUtils·googleMapsLoader·pageView*·dateSelectableRange·validateXlsxFile
    │   └── auth/   # 인증 인프라: storage·refreshManager·withLock·requestScope·singleSessionGrace·errorUiCoalesce·switchClientState — CLAUDE.md §인증 정본
    ├── hooks/      # useAlert·useListPagination·use-grid-page-props·useExcelDownload·useDownloadBulkFailList·useConfirmDialog·useSuccessDialog·useMobileAuthFlow·useGuestCodeList 등
    ├── types/      # mobileAuth · bulkUploadResult ※ 공통코드·notification 타입은 @repo/api 직접 (re-barrel 금지 — 규칙 3)
    └── constants/  # permissions · pagination · timeOptions · guestCommonCodes(SSOT) · entity-domains.js(ESLint 용)
```

---

## 6. 공통 컴포넌트 운영 규칙

### DataGrid (TanStack Table)

> **운영 레퍼런스 정본은 [COMPONENT-GUIDE.md §7](./COMPONENT-GUIDE.md)** — Props·readFormat 지원값·행 선택(`selectedKeys`/`selectedKey`/`disabledKeys`)·가상화·네이티브 툴팁·호버 밑줄·컬럼 파일명 전체. 이 절은 **배치 아키텍처 규칙**(레이어 예외)만 둔다.

- **배치**: `shared/components/data-grid.tsx` — `readFormat` 공통코드 치환을 위해 `useCommonCodeStore.getState()`(`@repo/common-code`)를 **직접 구독**하므로 `shared/ui`가 아닌 `shared/components`에 둔다. 이는 **규칙 12 문서화 예외**(`data-grid.tsx` 주석이 본 절을 인용).
- **lookup 실패 시 빈 값**(`?? ''`) — raw 코드(`'P'`·`'M'` 등)·`codeNickname`/`codeDescription` 표시 폴백 금지 ([COMMON-CODE-GUIDE §표시는 codeName 만](./COMMON-CODE-GUIDE.md)).
- 셀 내 비즈니스 로직 분기 금지(가공은 `[Domain]Columns.tsx`). Fast Refresh: 컴포넌트+비컴포넌트 분리(§11).

### AlertProvider / useAlert

- 확인·알림 다이얼로그는 **`useAlert`만** 사용 (`alert.confirm`, `alert.success`, `alert.error`)
- `window.alert`, `window.confirm` 직접 사용 금지

---

## 7. 공유 패키지 운영 규칙 (@repo/design-token, @repo/api, @repo/icons)

| 패키지 | 역할 | import 경로 |
|--------|------|-------------|
| `@repo/design-token` | 디자인 토큰·Tailwind 프리셋·CSS 변수 | `@repo/design-token/tokens`, `@repo/design-token/tailwind/preset.js` |
| `@repo/api` | API 타입·에러코드 상수·URL 빌더·에러 유틸 | `@repo/api`, `@repo/api/types` |

**@repo/api 사용 규칙:**

```typescript
// ✅ 에러 코드·유틸
import { BIZ_ERROR_CODES, getApiErrorMessage, parseApiError } from '@repo/api'

// ✅ 타입은 import type
import type { ServerResponse, ApiError } from '@repo/api/types'

// ✅ URL 빌더는 shared/config/api 경유 (직접 import 금지)
import { buildApiUrl } from '@/shared/config/api'  // => '/web/v1/...'
```

**새 @repo/api 모듈 추가 시**: `api/package.json exports` 1곳만 추가 (appUser tsconfig 수정 불필요).

**@repo/icons 사용 규칙:**

```typescript
// ✅ named import (tree-shaking)
import { TransportTypeBus } from '@repo/icons'

// ✅ 동적 lookup (공통코드 codeType + codeId)
import { getCodeIcon } from '@repo/icons/map'
const Icon = getCodeIcon('TRANSPORT_TYPE', 'BUS')
```

SVG 추가/삭제 후 `pnpm generate:icons` 실행 (`pnpm install` 시 자동).

**webAdmin `@repo/icons` 연동**

- `webAdmin/package.json` — `"@repo/icons": "workspace:*"`
- `webAdmin/svg.d.ts` (루트) — `*.svg` → React 컴포넌트 타입 선언 (`packages/icons/src/svg.d.ts` 보완)
- `vite.config.ts` — `svgr({ include: '**/packages/icons/**/*.svg' })` 플러그인

**패키지에 넣는 것 vs 각 앱이 가지는 것:**

| 공유 (@repo/api, @repo/design-token, @repo/icons) | 앱 전용 (각 프로젝트) |
|----------------------------|-----------------------|
| API 에러 코드 상수 | Axios 인스턴스·인터셉터 |
| API 공통 타입 (`ServerResponse` 등) | 플랫폼별 암호화 로직 |
| 디자인 토큰·Tailwind 프리셋 | refresh·리다이렉트 로직 |
| URL 빌더 팩토리 | 인증 스토어·에러 처리 방식 |
| 공유 SVG 아이콘 (공통코드 매핑) | 앱 전용 아이콘 (`@assets`) |

**API 클라이언트 핵심 동작 (getHttpClient):**

| 상황 | 동작 |
|------|------|
| 모든 요청 | Bearer 토큰 자동 주입 |
| `success: false` | Gateway 에러 throw (`ApiError`) |
| JWT 에러 (`11XXX`) · `UNAUTHORIZED` (`92001`) + 비공개 API | silent refresh 시도 |
| refresh 실패 | `processQueue(error)` → `await clearTokens`(kick·`resync…`·또는 `withPersistWriteSuppressed`(키+`authEpoch++`)) + `onAuthError`→(가능 시 생략·)`clearAuth` → (coalesce 후) 알림·`/` |
| 403 | `/error/403` 리다이렉트 |
| PUBLIC_API_PATHS | JWT 에러 시 리다이렉트 생략, 에러만 reject |

---

## 8. 핵심 도메인 플로우

로그인(Step-based `LoginStepResolverV1`) · 조직 전환(헤더 SelectBox) · 약관 재동의 · 인증 만료 — 4개 플로우의 단계별 상세·파일 매핑은 [`.claude/knowledge/webadmin.md` §핵심 도메인 플로우](../../.claude/knowledge/webadmin.md) 참조. 강제 규칙은 [webAdmin/CLAUDE.md §인증/토큰](../CLAUDE.md).

## 9. 성능 최적화 전략

### 번들 최적화

- **Vendor Chunk 분리** (`vite.config.ts` `manualChunks`):
  - `react-runtime`: React + React-DOM + scheduler + Zustand
  - `tanstack`: Router, Query, Table 등 TanStack 패키지
  - `form`: Zod + react-hook-form + @hookform/resolvers
  - `radix`: @radix-ui 전체
  - `date-fns`, `axios`, `icons`(lucide-react), `dnd`(@dnd-kit)
  - `lottie`: lottie-react + lottie-web — 결과 화면(회원가입 완료) 방문 시에만 지연 로드
  - `sse`: @microsoft/fetch-event-source — 캐시 분리 목적. `NotificationInit` 프로바이더가 정적 import하므로 초기 로드 제외는 불가
  - `dom-utils`: dompurify — 캐시 분리 목적. `terms-reagree`·`sign-up` 라우트가 정적 import하므로 초기 로드 제외는 불가
  - 매칭 안 된 소형 라이브러리는 앱 코드와 함께 번들 (vendor fallback 시 순환 참조 발생)
- **Lottie 지연 로드 (React.lazy)**:
  - `routeTree.gen.ts` 가 모든 라우트를 **정적 import** 하므로, TanStack Router 파일 기반 라우팅만으로는 초기 번들에서 Lottie를 제외할 수 없다.
  - `routes/auth/result.$variant.tsx` 에서 `ResultView`(→ `AuthResultIllustration` → lottie-react 체인)를 `React.lazy()` + `Suspense` 로 감싸 **결과 화면 진입 시에만** lottie 청크가 다운로드되도록 한다.
  - 라우트 파일에 정의된 가드(`beforeLoad`)·타입·config(`resultVariants`)는 lottie 의존성 없으므로 eager 번들에 남겨도 무방.
- **결과 화면(`result.$variant`) 뒤로가기 차단**:
  - 회원가입·약관 재동의·로그인 완료 후 결과 화면으로 이동할 때 **`replace: true`** 를 사용해 히스토리 스택에 마지막 플로우 페이지를 남기지 않는다 (`useSignup`, `useInviteSignup`, `useTermsReagree`, `navigateAfterLoginByRole`).
  - 결과 화면 컴포넌트(`ResultPage`)는 **`popstate` 이벤트 인터셉트** (mount 시 `history.pushState` + 이벤트 리스너)로 브라우저 뒤로가기를 완전 차단한다. TanStack Router의 `navigate()` 는 `pushState`를 사용해 `popstate` 를 발생시키지 않으므로 프라이머리 버튼 동작에는 영향 없음.
  - variant 는 서버 userRole codeId(`O`·`R`·`A`·`U`·`P`) 또는 `access` — `'owner'`·`'partner'` 등 문자열은 `VALID_VARIANTS`에 없어 `/`로 리다이렉트됨.
- **라우트 코드 스플리팅**: `routeTree.gen.ts` 는 모든 라우트를 정적 import — 별도 `.lazy.tsx` 파일을 생성하지 않으면 자동 lazy splitting 없음. Rollup 이 `manualChunks` 기준으로 vendor 청크를 분리하되, 앱 코드 청크는 정적 import 그래프에 따라 묶인다. 결과 화면처럼 **무거운 라이브러리를 late-load 해야 하는 라우트**는 위의 `React.lazy()` 패턴을 사용한다.
- **workspace 패키지 사전 번들링 제외**: `optimizeDeps.exclude: ['@tanstack/react-query-devtools', '@repo/api', '@repo/common-code', '@repo/icons']` (exports/paths 직접 해석, 단일 인스턴스 보장). `optimizeDeps.include: ['axios']` 만 사전번들 강제 — 나머지는 초기 스캔 자동 발견
- **번들 분석**: 프로덕션 빌드 후 `dist/stats.html` (`rollup-plugin-visualizer`) 로 청크별 실제 크기를 확인한다.

### API 최적화

- **`meQueryKey(authEpoch)` 캐시 격리**: `useGetMe`는 `meQueryKey(authEpoch)` = `['auth', 'context', authEpoch]`를 queryKey로 사용. 로그아웃·재로그인·다탭 병합 시 `authEpoch`가 증가하면 이전 세션의 `getUserContext` 캐시가 새 세션 쿼리에 섞이지 않음. `staleTime: 0, gcTime: 0, refetchOnMount: 'always'`로 장기 캐시도 방지
- `ME_QUERY_KEY` 상수 공유: `entities/auth/useGetMe.ts`에서 export, 소비처에서 반드시 이 상수 사용 (하드코딩 금지). `invalidateQueries({ queryKey: ME_QUERY_KEY })`는 prefix 매칭으로 모든 epoch 쿼리를 무효화
- 세션 토큰 갱신 직후(로그인·조직 선택): `features/auth/refreshAuthContext.ts`의 `refreshAuthContextFromServer()`로 `getUserContext` 1회 반영 → `queryClient.setQueryData(meQueryKey(authEpoch), …)` + `syncFromMe`. 실패 시 `invalidateQueries(ME_QUERY_KEY)` 폴백
- 조직 전환: `applySwitchClientSuccess`가 `getUserContextAfterSwitchWithRetry` → 성공 시 `ctx.currentUser` → 단일 `setAuth` + `setQueryData(meQueryKey(authEpoch))`. 완전 실패 시 LoginComplete `stepData` 폴백으로 `setAuth` + `invalidateQueries(ME_QUERY_KEY)`. `refreshAuthContextFromServer` 미사용
- **조직 전환 후 도메인 캐시**: 도메인 목록 쿼리는 별도 invalidate/remove 없음. 모든 도메인 쿼리가 `clientNo`를 queryKey에 포함하므로 조직 전환 = 키 변경 = 자동 격리. **도메인 전역** `removeQueries`/`invalidateQueries`는 `setAuth` 직후 시작된 새 조직 in-flight 쿼리를 취소해 로딩 무한 루프 유발 — **금지**. `ME_QUERY_KEY` invalidate는 **`getUserContext` 완전 실패 후 LoginComplete `stepData` 폴백** 때만 허용(앞 문단).
- 알림: `POST /notifications/getNotificationList` + `POST /sys/v1/sse/connect` (Bearer, `@microsoft/fetch-event-source`, `openWhenHidden: true`, URL은 `buildSysApiUrl` → `@/shared/config/api`). SSE는 로그인·조직 준비 후 단일 연결, 로그아웃 시 `enabled`로 abort. 수신 시 목록 `invalidate` (서버는 재조회 신호 위주). 읽음: `updateNotificationRead` (`POST /notifications/updateNotificationRead`, body `{ notificationNo }`) · `updateAllNotificationRead` (`POST /notifications/updateAllNotificationRead`, body `{}`)
- 공통코드: `CommonCodeProvider` 앱 로드 시 1회 `fetchCommonCodes()` → 모든 DataGrid `readFormat` 치환 적용

---

## 10. 행사 도메인 — 라우트 진입 시 fresh data 정책

- 행사 4개 라우트(`/event/{schedule,member,room,transport}/list`)의 행사 선택 진실은 **URL search param `eventCode`** — store 는 search 에서 단방향 hydrate.
- `useFreshOnRouteEnter(FRESH_KEYS)` 는 라우트 진입 시 **캐시 폐기만** 담당.
- 목록 조회·옵션일정 표시/접수 대상자(Target) 계약, search 스키마, navigate 패턴, 신규 라우트 체크리스트 등 상세는 [`.claude/knowledge/webadmin.md` §행사 도메인 — fresh data·옵션일정 계약](../../.claude/knowledge/webadmin.md) 참조 (MR 리뷰용).

## 11. 금지 패턴 (Anti-patterns)

> 금지 패턴 카탈로그(표·사례)는 [`.claude/knowledge/webadmin.md` §금지 패턴](../../.claude/knowledge/webadmin.md) — reviewer 가 집행한다. 대표 항목: 낙관적 업데이트, catch 내 alert.error, 비memo 콜백을 effect deps 에 넣는 닫힘 리셋, 배럴 re-export.

## 12. 과제 관리

이 문서(ARCHITECTURE)에는 원칙·구조·플로우만 둔다. 진행 중 과제 표·ID는 이 문서에 넣지 않는다. 과제·버그·개선 아이템은 팀 이슈 트래커(GitLab Issues)에서 관리한다.

---

## 13. 부록

공개 API 경로(`PUBLIC_API_PATHS`) · JWT 에러 skip 경로 · API 서버 스펙 참고(server-docs·OpenAPI) · `BIZ_ERROR_CODES` 사용 패턴은 [`.claude/knowledge/webadmin.md` §부록](../../.claude/knowledge/webadmin.md) 참조.