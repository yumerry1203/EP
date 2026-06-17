# 컴포넌트 개발 가이드

> Tailwind CSS·shadcn/ui·컴포넌트 규칙. 정본: `tailwind.config.js`, `shared/ui`, `shared/components`, [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## 📚 목차

1. [컴포넌트 작성 규칙](#1-컴포넌트-작성-규칙)
2. [Tailwind CSS + shadcn/ui 스타일링](#2-tailwind-css--shadcui-스타일링)
3. [컴포넌트 사용 가이드](#3-컴포넌트-사용-가이드)
4. [폴더 구조별 규칙](#4-폴더-구조별-규칙)
5. [실전 예시](#5-실전-예시)
6. [PR 전 체크리스트](#6-pr-전-체크리스트)

---

## 1. 컴포넌트 작성 규칙

> **기본 작성 규칙(arrow fn · `displayName` 필수 · Props=`interface` · `shared/ui` 인터랙티브 컴포넌트=`forwardRef`)은 [`webAdmin/CLAUDE.md` §코드 컨벤션](../CLAUDE.md)이 always-on 정본**이고 ESLint 가 강제한다(중복 제거 — SSOT+참조, `/compound` §2). 이 절은 webAdmin 컴포넌트 고유 보강만 둔다.
>
> *왜 `forwardRef`*: 부모가 자식 DOM 에 접근(react-hook-form Controller·focus 등). React 는 ref 를 수동 전달해야 한다(Vue 와 달리 자동 아님).

### ✅ Rule 1-5: Fast Refresh — 컴포넌트와 비컴포넌트를 같은 파일에 export하지 않기

React Fast Refresh는 파일이 **React 컴포넌트만** export하는 경우에만 정상 동작한다. 한 파일에서 컴포넌트 + 타입/상수/유틸을 함께 export하면 경고가 뜨고 HMR이 전체 새로고침으로 폴백한다.

- ❌ 같은 파일에서 컴포넌트 + 비컴포넌트(타입·상수·셀 렌더러) export
- ✅ `*Columns.tsx`(타입·상수·셀 렌더러)와 컴포넌트 파일로 분리 — 정본: `entities/event/ui/EventListColumns.tsx` ↔ `EventList.tsx`

**DataGrid 컬럼 정의 규칙**:
- JSX 셀 렌더러가 포함된 컬럼 정의는 `ui/` 폴더의 `[Domain]Columns.tsx`(PascalCase) 파일로 분리
- 순수 타입·상수만 있으면 feature/entity 루트의 `constants.ts`에 배치 (model/ 서브폴더 사용 금지 — flat 구조)
- **셀 내 툴팁**: `<Tooltip>` (Radix) 사용 금지. DataGrid `ellipsis: true` 컬럼은 네이티브 `title` 자동 부여 — 대량 행 환경에서 Radix Tooltip mount/unmount 비용이 과도함 (§9 참고)
- 이미 적용된 예: `entities/event/member/ui/MemberListColumns.tsx`(참가자명), `entities/event/ui/EventListColumns.tsx`, `features/company/group/list/ui/GroupListColumns.tsx`, `features/company/orgnz/member-move/ui/popup/OrgnzViewMembersColumns.tsx`, `features/company/orgnz/OrgnzMemberTableColumns.tsx`
- 구성원 목록 **상태** 컬럼은 `readFormat: 'MEMBERSHIP_STATUS'`가 아니라, **셀 렌더러**가 `formatMembershipStatusDisplay(dataItem, statusLabelMap)`(`memberList.utils`)로 라벨 + `daysUntilExpire`를 합성한 문자열(예: `가입대기 (D-7)`)을 그린다. 공통코드 lookup만으로는 만료 전/후 `P`를 구분할 수 없기 때문이다. 행 데이터는 `MemberItem` DTO 직접 소비(별도 VM 없음 — conventions.md §서버 필드 직소비). **`codeId`별 표시 오버라이드(예: `A: '가입완료'`)는 하지 않는다** — 서버 `codeName`이 정본(COMMON-CODE-GUIDE §「표시는 codeName만」).

---

### ✅ Rule 1-6: Custom Hooks는 별도 파일로 분리

비즈니스 로직(API 호출, mutation, **에러 처리·제출 플로우**)은 `features/*/` 루트 훅에 두고, UI는 훅만 사용한다 (flat 구조 — `model/` 서브폴더 없음). mutation 표준(try/catch handler + `invalidateQueries`, 에러 alert는 전역 `MutationCache.onError` 위임)은 [`webAdmin/CLAUDE.md` §mutation 패턴](../CLAUDE.md) 정본.

- ✅ 일반 mutation 정본 `features/company/group/list/useUpdateGroup.ts` — `mutateAsync` 후 `alert.success` + `invalidateQueries`. catch는 비움(전역 핸들러가 alert)
- ✅ auth 예외 — DEVICE_CONFLICT(31017) 등 특수 코드는 훅에서 직접 처리 (`features/auth/login/useLogin.ts`)
- ✅ 위임 후보 조회 — 팝업 오픈 `useQuery` + `meta: { silent: true }`, DataGrid 라디오 단일 선택 (`features/company/group/delegation/useDelegatePermissionSearch.ts`). `shared/hooks/useSingleComplete.ts` onSearch 모드 동일
- ✅ UI(`features/auth/login/ui/LoginForm.tsx`)는 훅 호출 + 폼 바인딩만
- ❌ features 훅에서 `@repo/api` 함수를 `useMutation` 없이 직접 `await` → 전역 `MutationCache.onError` 미동작 (예: 구 `useVerifyBizAuth`)
- ❌ UI에서 try/catch·`getApiErrorMessage`·`alert.error` 직접 작성 → 에러 처리는 훅으로 분리

---

## 2. Tailwind CSS + shadcn/ui 스타일링

### 🎯 핵심 개념

- **Tailwind CSS** — 유틸리티 클래스 기반 CSS 프레임워크. CSS 파일 없이 클래스 조합으로 스타일링하고, 빌드 시 미사용 스타일이 제거된다.
- **shadcn/ui** — 설치형 컴포넌트(일반 라이브러리 아님): `npx shadcn@latest add button` → `src/shared/ui/button.tsx`로 **프로젝트에 복사**되어 코드 소유권을 가지고 자유롭게 수정한다. Tailwind 클래스로만 스타일링.

---

### 🛠️ 필수 도구

#### 1. `cn()` 함수 - 클래스 병합

**위치:** `src/shared/lib/utils.ts`

**역할:** Tailwind 클래스를 충돌 없이 병합 (조건부 + 외부 `className` 머지, 충돌 시 마지막 것만 적용). import: `import { cn } from '@/shared/lib/utils'`.

- ✅ `cn("px-4 py-2", isActive && "bg-blue-500", className)` — 조건부·외부 클래스 병합
- ✅ `cn("text-red-500", "text-blue-500")` → `"text-blue-500"` (중복 자동 해소)
- ❌ 문자열 결합 `"text-red-500 text-blue-500"` → 둘 다 적용돼 예측 불가

#### 2. `cva()` 함수 - 변형 관리

`class-variance-authority` — variant/size를 타입 안전하게 관리(`VariantProps<typeof xVariants>`). **프로젝트 variant 정의 정본**: `shared/ui/styles/*.variants.ts`(button·badge·input·checkbox·radio). 적용 패턴(cva + forwardRef + `cn()`)은 그 소스 + cva 공식 문서. 특정 조합만 스타일은 `compoundVariants`.

#### 3. `tailwind.config.js` - 디자인 토큰 (design-token 프리셋)

**역할:** 디자인 시스템 값 정의. webAdmin은 **design-token의 Tailwind 프리셋**(`@repo/design-token/tailwind/preset.js`)을 `presets`로 쓰고 프로젝트별 값만 `theme.extend`로 확장한다. 정본: `fe/webAdmin/tailwind.config.js`.

프리셋에 포함된 Typography 시스템:
- **Title**: `text-title-1` ~ `text-title-8` (32px ~ 16px) — 예: `<h1 className="text-title-1">`
- **Body**: `text-body-1` ~ `text-body-8` (16px ~ 12px) — 예: `<p className="text-body-1">`

**참고:** Typography, spacing, colors, borderRadius 등은 design-token `tailwind/preset.js` 정의. spacing은 표준 Tailwind 스케일(design-token에 override 없음). fontWeight: `regular(400)`·`medium(500)`·`semibold(600)`·`bold(700)`.

#### 4. `@layer components` - 복잡한 커스텀 스타일

**위치:** `src/index.css`

**역할:** 가상 선택자(`::before`·`::after`) 등 Tailwind 클래스로 표현하기 어려운 스타일. **실제 정의가 정본** — Sonner Toast·Calendar range·`.data-grid-scroll` 스크롤바 등 `src/index.css`의 `@layer components` 블록 참고 (가상 예시를 이 문서에 두지 않는다).

---

## 3. 컴포넌트 사용 가이드

### 컴포넌트 계층 구조

```
shared/
├── primitives/      (Radix headless - 내부 전용, 직접 import 금지)
├── ui/              (순수 UI - primitives + 옵션+스타일, 로직 없음)
└── components/      (로직 포함 - AlertProvider, SingleComplete 등)
    ↓
entities/*/ui        (엔티티 표시 - 도메인 특화)
    ↓
features/*/ui        (기능 구현 - 비즈니스 로직)
    ↓
widgets              (복합 컴포넌트 - 여러 features 조합)
    ↓
routes               (페이지 - 레이아웃과 조합)
```

### Shared UI 컴포넌트

- **프리미티브·기본 셸**: `shared/ui/*.tsx` — **배럴 없음**. 예: `@/shared/ui/button`, `@/shared/ui/input`, `@/shared/ui/card`.  
- **복합·그리드·검색 입력**: 소스가 `shared/components/*.tsx`인 항목은 **해당 파일에서 직접** import (예: `@/shared/components/combobox`, `@/shared/components/data-grid`).  
- **DataGrid, SingleComplete, TreeMultiSelect** 등은 전부 `shared/components` 소스 파일 경로를 쓴다 (`shared/ui` 아님).

#### Button (`@/shared/ui/button`)

- variant: `default`·`secondary`·`danger`·`outline`·`common`·`muted`·`border`·`ghost` · size: `sm`·`default`·`lg`. 정의 정본 `shared/ui/styles/button.variants.ts`.

#### Input 계열 *(레퍼런스 — 용도에 맞는 것 선택)*

`Input`은 텍스트(base) 전용. 비밀번호·이메일·파일·검색·숫자 등은 전용 컴포넌트를 쓴다. Props·기본 사용은 각 소스 정본.

| 용도 | 컴포넌트 | 비고 |
|------|----------|------|
| 일반 텍스트 | `Input` | clearable·startIcon·endIcon·error·size |
| 이메일 | `InputEmail` | type="email" 고정 |
| 비밀번호 | `InputPassword` | 표시/숨김 토글·Caps Lock 경고 |
| 파일 | `FileUpload` (`shared/components`) | 드래그·멀티 |
| 검색+단일선택 | `SingleComplete` (`shared/components`) | items·onSelectItem |
| 숫자/전화 | `InputNumber`·`InputTel` | 포맷·검증 `shared/lib/input-number.ts` + `useNumberInput` |

**`clearable` + Radix Dialog 탭 접근성(소스에 안 드러남)**: `Input.clearable`(기본 `true`)은 X 버튼(`<button tabIndex={-1}>`)을 DOM에 추가 → Radix Dialog(`@radix-ui/react-focus-scope`)의 `MutationObserver`가 포커스 요소 목록을 재계산하며 **Tab 순서가 깨질 수 있다**. Dialog 내부 폼에서 Tab 접근성이 필요하면 `clearable={false}` 명시(`InputTel`도 내부 `Input` 사용 → 동일).

#### Card / Badge

- **Card** (+`CardHeader`/`CardTitle`/`CardDescription`/`CardContent`/`CardFooter`, shadcn 조합) · **Badge** (variant: `primary`·`secondary`·`success`·`danger`·`outline` 등). 사용·Props 정본은 소스(`shared/ui/card.tsx`·`badge.tsx`).

#### Popup (`@/shared/ui/popup`)

확인/취소 모달 래퍼. 전체 Props는 소스 `PopupProps` 정본 — 아래는 **동작이 비자명한 prop**만.

| prop | 의미 |
|------|------|
| `open`/`onOpenChange` | Radix Dialog 제어 |
| `confirmDisabled` | **실제** `disabled`(필수값 미충족·mutation 중 비활성). `onConfirm` 내부 검증으로 대체 금지 |
| `confirmMuted` | **deprecated** → `confirmDisabled` |
| `onClose` | X 버튼 전용 — `onCancel`과 분리 |
| `bodyScrollable` | 본문 스크롤(기본 `true`; `false`는 내부 absolute 드롭다운용) |
| `title`/`titleAlign`·`hideCancel`/`hideConfirm`·`confirmDisabledTooltipContent`·`size` | 제목·정렬·버튼숨김·비활성 툴팁·크기(`sm`/`md`/`lg`) |

> Figma 레이아웃: 헤더 `h-[72px]`·`px-7`, 푸터 버튼 `min-w-[200px]`.

**`confirmDisabled` 규칙(함정)**: `!form.formState.isValid || isPending`(탭 있으면 탭별 분기). **금지** — `isPending`만 체크(필수값 미입력 시 버튼 활성) · `onConfirm` 내부 `return`(버튼 활성인데 무반응). `mode:'onBlur'`여도 `isValid`는 `defaultValues` 기준 초기 계산(빈 defaults→비활성, 수정 팝업 `form.reset(existing)`→활성). 페이지 폼 제출 버튼도 동일 패턴. 코드·전체표 정본: [FORM_VALIDATION_GUIDE §2.5](./FORM_VALIDATION_GUIDE.md).

**Popup 안 `<form>` + Enter(함정)**: `<form>` 쓰면 **`onSubmit={(e)=>e.preventDefault()}` 필수** — Enter의 URL GET 제출이 `validateSearch` 라우트에서 Zod 런타임 에러(예: `orgnzNo` 누락). 확인은 푸터 `onConfirm`(`type="button"`)만. 가능하면 `<form>` 없이 `div`+`FormProvider`(`TransportFormModal`·`EventCreateEditPopup`). 정본 [FORM_VALIDATION_GUIDE §2.5.1](./FORM_VALIDATION_GUIDE.md).

#### DatePicker / DateRangePicker (`@/shared/components/date-picker`, `@/shared/components/date-range-picker`)

내부 트리거는 `Input`과 동일한 스타일 계열이다.

- `error?: boolean` — 검증 실패 시 `Input`과 같이 `border-danger` 적용. 캘린더가 열린 상태(`open`)에서의 primary 테두리는 `error`가 아닐 때만 유지한다.

##### 행사·일정 검색 등 “접속 연도 전체 구간” 기본값 (`@/shared/lib/format`)

기획서의 “접속한 연도의 1/1 ~ 12/31” 기본 검색구간과 API `YYYYMMDD` 세트를 같은 규칙으로 맞출 때 다음을 정본으로 쓴다.

- `getLocalCalendarYearRange(reference?)` (`@/shared/lib/format`) — 로컬 연도의 `startDate` / `endDate` (`date-fns` + `startOfDay`). 그 밖에 날짜 포맷·YYYYMMDD 변환 등은 같은 파일의 **`formatDate`** · **`toYmd`** 등을 쓴다.

- 목록 페이지에서 **첫 진입 요청 바디와 폼 기본값**을 동일 연도 스냅샷으로 맞추는 예시: `features/event/event-list/eventListSearch.ts`의 `createEventListInitialSearchState` + `features/event/EventSearchForm` 의 `defaultPeriod` / `resetPeriod` / `syncedPeriod` / `restrictPeriodPickersToTodayOrFuture={false}` (지나간 일자까지 기간에 포함·초기 진입 시 `minDate` 비제약).
  - `syncedPeriod`: 외부 상태(행사 선택 등)로 날짜 필드를 동적 제어 — `undefined`=동기화 없음(기본), `null`=날짜 초기화(미선택), `{ startDate?, endDate? }`=해당 날짜로 자동 설정. `resetPeriod` 반환 타입도 `{ startDate?: Date; endDate?: Date }` (옵셔널) 허용.

실제 검색 세맨틱(기간 겹침 등)은 API 쪽 정의를 따르고, FE는 시작·종료일을 해당 규격으로만 전달한다.

#### GooglePlaceInput (`@/shared/components/GooglePlaceInput`)

Google Places 자동완성. 두 가지 모드(prop으로 분기):

| 용도 | `country` | `enableMapPreview` | 콜백 사용 |
|---|---|---|---|
| **행사 위치** (`features/event/**`) | 미지정(글로벌, 해외 허용) | `true`(기본) | `onPlaceResolved`(좌표·placeId)·`onMapPreviewChange` |
| **사업자/회사 주소** (`BusinessInfoForm`·`CompanyForm`) | `'kr'` | `false` | `onChangeValue` · `onPlaceCleared` · `onPlaceSelected` · `onAddressResolved` |

공통 props:
- `value` / `onChangeValue` — 자동완성 선택·타이핑 양쪽에서 `prediction.description` / 입력 텍스트가 전달됨.
- `error?: boolean` — 검증 오류 시 빨간 테두리.
- `onPlaceCleared?` — 사용자 타이핑(handleChange) 시 호출. 자동완성 항목 클릭에서는 호출 안 됨.
- `onPlaceSelected?(placeId)` — 자동완성 항목 클릭(handleSelect) 시 호출. 좌표 없이 "사용자가 선택했다"는 신호만 추적(사업자/회사 주소용 sentinel 동기화).
- `onAddressResolved?({ postalCode })` — PlaceDetail 응답에서 `address_components.postal_code` 추출 후 호출. `enableMapPreview === false` 라도 이 콜백이 있으면 PlaceDetail 호출됨.
- `autoResolveFromValue?` — 수정 화면 초기값에서 1회 지오코딩(지도 미리보기 활성 시).
- `initialCoordinates?` — 서버 응답 좌표가 있을 때 지오코딩 없이 즉시 지도 미리보기 표시(수정 화면 성능 최적화).

지도 미리보기는 `enableMapPreview === true` 일 때 `PlacePreviewCard`(`@/shared/components/PlacePreviewCard`)가 자동 렌더된다. 스크립트 동적 로드 유틸: `@/shared/lib/googleMapsLoader`. 환경변수: `VITE_GOOGLE_MAPS_API_KEY`.

**`PlacePreviewCard` 내부 구현 주의사항**:
- Google Maps JS API `v=weekly&libraries=places,marker` 로드 필수 (`googleMapsLoader.ts` 기 포함).
- `AdvancedMarkerElement`를 사용하므로 `Map` 생성 시 **`mapId: 'DEMO_MAP_ID'`** 가 필수. `mapId` 없으면 Google Maps가 에러 오버레이를 지도 위에 직접 렌더해 X 버튼 클릭 전까지 지도가 보이지 않는다.
- `mapsReady` 폴링 조건: `window.google.maps.marker.AdvancedMarkerElement` — Maps 스크립트 로드 완료 후 `marker` 라이브러리도 준비된 시점에 지도 초기화.

**사업자/회사 주소 폼 통합 패턴** (`BusinessInfoForm`·`CompanyForm` 참고):
- 폼 스키마에 hidden `addrPlaceId: z.string().min(1, '검색 목록에서 장소를 선택해 주세요.')` sentinel 필드 추가
- `onPlaceSelected` 에서 `setValue('addrPlaceId', placeId, { shouldValidate: true })`, `onPlaceCleared` 에서 `setValue('addrPlaceId', '', { shouldValidate: true })`
- `onChangeValue` 는 **`field.onChange` 직결이 아니라** `setValue('addr', v, { shouldValidate: true })` — cmdk + RHF Controller 조합에서 `field.onChange` 만으로는 RHF reValidate 가 안 일어남
- 수정 폼은 `initialData.address` 있을 때 `addrPlaceId: 'SERVER_RESTORED'` sentinel 로 채워 기존 주소를 검증 통과
- `error` prop / `FieldError` 모두 `errors.addr ?? errors.addrPlaceId` 양쪽 잡음 (`addr` 빈 → "주소를 검색해…", `addr` 채워졌지만 `placeId` 빈 → "검색 목록에서 장소를 선택…")

**키보드 접근성**: 내부적으로 cmdk(`@/shared/primitives/command`) 기반 — 인풋에 `role=combobox`·`aria-expanded`·`aria-controls`·`aria-activedescendant`, 항목에 `role=option`·`aria-selected` 가 자동 부여된다. 지원 키: ↑/↓(이동·순환), Enter(강조 항목 선택, 후보 없거나 빈 입력일 때만 검색 폴백), Esc(닫기). 외부 클릭 시 닫힘은 `document.mousedown` 리스너로 처리(blur+setTimeout race 없음).

### Entities UI 컴포넌트

#### UserCard (`@/entities/auth/ui/UserCard`)

`<UserCard user={user} />` — `user: UserContextUser`(`@repo/api/auth`). **읽기 전용**(액션 없음). 아바타·이름·이메일·역할·상태 표시. 정본: `src/entities/auth/ui/UserCard.tsx`.

### Features UI 컴포넌트

#### LoginForm (`@/features/auth/login/ui/LoginForm`)

`<LoginForm />` — 비즈니스 로직 포함(유효성 검사·에러 처리·폼 상태·로딩). 내부에서 `useLogin` 훅 사용. 정본: `src/features/auth/login/ui/LoginForm.tsx`.

---

## 4. 폴더 구조별 규칙

> **레이어 정의·배치 기준·import 규칙·레이어별 good/bad 예시의 정본은 [ARCHITECTURE.md §3~4](./ARCHITECTURE.md)** (레이어 가이드·결정표). 이 절은 **컴포넌트 작성 관점**의 보강(파일명 컨벤션·forwardRef/cva 적용 범위·로컬 상태 선택 기준)만 둔다.

### 📁 `shared/ui`

**용도**: 순수 UI 컴포넌트, 디자인 시스템 요소  
**특징**: 비즈니스 로직 없음, 도메인 독립적  
**구조**: `shared/primitives`(Radix headless)를 import해 **옵션+스타일** 적용 후 export. `styles/`(Tailwind/cva variants) + 컴포넌트(.tsx). 컴포넌트 전용 유틸·상수는 해당 파일 내부 또는 별도 `.constants.ts` 파일로 둠.  
**참고**: `shared/primitives`는 직접 사용하지 않고, 반드시 `shared/ui` 래퍼를 거쳐 export함 (ARCHITECTURE.md 참고).

**규칙:** (구현 정본: `src/shared/ui/button.tsx` 등 실제 소스)
- ✅ 반드시 `forwardRef` 사용 (Button, Input, Progress, RadioCardGroup, MultiSelectBox 등 Primitives 전체)
- ✅ `cva()` variant 시스템 필수 (variant 있는 컴포넌트)
- ✅ `className` props 받아서 `cn()`으로 병합
- ❌ API 호출, 상태 관리 금지

---

### 📁 `shared/components` (Logic Components)

**용도**: 로직이 있지만 도메인 독립적인 컴포넌트  
**실제 포함**: `AlertProvider`(useAlert 모달), `AutoBreadcrumb`, `ErrorBoundary`, `SystemErrorPage`·`SystemErrorFullPage`·`ErrorPageShell`·`ErrorPageContent`(Query/Mutation `NETWORK_ERROR`·5xx 풀스크린 오버레이 — **`routes/__root.tsx` 마운트**, `ErrorPageShell` `<Link>` 때문에 `RouterProvider` 안이어야 함), `NotFoundView`·`RouteErrorView`·`NetworkErrorView`(root `notFoundComponent`/`errorComponent` 공용 — `__root.tsx`에 연결, `/error/404`·`/error/network` 라우트), `GooglePlaceInput`, `PlacePreviewCard`, `BulkUploadResultPopup`(`bulk-upload-result-popup`) 등

**파일명 컨벤션 (혼재 허용)**:
- **PascalCase** — Provider · Boundary · 1대1 React 컴포넌트 파일 (예: `AlertProvider.tsx`, `ErrorBoundary.tsx`, `AutoBreadcrumb.tsx`, `GooglePlaceInput.tsx`, `PlacePreviewCard.tsx`)
- **kebab-case** — 다수 export·utility·shadcn-style 조합 컴포넌트 (예: `data-grid.tsx`, `combobox.tsx`, `date-picker.tsx`, `single-complete.tsx`)
- import는 항상 **파일 경로 그대로**(`@/shared/components/AlertProvider`, `@/shared/components/data-grid`). 디렉터리 배럴 없음.

#### SingleComplete·useSingleComplete 구조 정리

| 위치 | 역할 | 비고 |
|------|------|------|
| `shared/components/single-complete.tsx` | **순수 UI** – items 기반 단일 선택 | `useSingleComplete` + `shared/lib/single-complete` 사용 |
| `shared/lib/single-complete.ts` | **순수 함수** – normalizeItems, filterItemsByQuery | SingleComplete 로직 분리 |
| `shared/hooks/useSingleComplete.ts` | **검색/필터 훅** – API 모드 debounce, suggestions·loading | 정적 모드: normalizedItems 반환 |

**SingleComplete가 shared/components에 있는 이유**  
SingleComplete는 순수 UI 컴포넌트로 `items` 또는 `onSearch` 콜백을 통해 feature에서 API 연동 로직을 주입한다. (대표권한위임 팝업 `DelegatePermissionPopup`은 마스킹된 동명이인 구별을 위해 SingleComplete 대신 DataGrid 라디오 단일 선택으로 전환됨 — 후보는 `getRepresentativeDelegationCandidateList`로 조회.)

**규칙:** (구현 정본: `src/shared/components/AlertProvider.tsx` 등 실제 소스)
- ✅ 조건부 렌더링, 훅 기반 로직 포함 가능
- ✅ 전역 상태 (Zustand 등) 접근 가능
- ❌ 도메인별 API 호출 금지

---

### 📁 `entities/*/ui` (Domain Display)

**용도**: 도메인 데이터 표시 전용 (Read-only)  
**특징**: props로 데이터 받아 렌더링만 수행

**규칙:** (good/bad 예시 정본: [ARCHITECTURE.md §3 entities](./ARCHITECTURE.md) — `OrgnzCard` 콜백 prop 위임)
- ✅ props로 데이터 받기
- ✅ 내부 헬퍼 함수 (예: `getInitials`) 사용 가능
- ❌ API 호출 금지
- ❌ 상태 관리 (useState) 최소화
- ❌ 버튼 클릭 핸들러 등 액션 로직 금지

---

### 📁 `features/*/ui` (Business Logic)

**용도**: 비즈니스 로직 포함, 기능 단위 컴포넌트  
**특징**: API 호출, 상태 관리, 이벤트 핸들링

**규칙:** (good/bad 예시 정본: [ARCHITECTURE.md §3 features](./ARCHITECTURE.md) — `useLogin`/`LoginForm` 훅-UI 분리, 본 문서 §1 Rule 1-6)
- ✅ Custom Hooks (`features/*/use*.ts`) 사용 (flat 구조 — `model/` 서브폴더 없음)
- ✅ 로그인 완료·조직 선택 직후는 `refreshAuthContextFromServer`(`features/auth/refreshAuthContext.ts`)로 ME 캐시를 맞춘다. **헤더 조직 전환**은 `applySwitchClientSuccess`가 `getUserContext`(레이트리밋 백오프 포함)·실패 시 LoginComplete `stepData` 폴백으로 `setAuth`/`invalidateQueries(ME_QUERY_KEY)`까지 처리 — 위젯은 `useAuthStore`·`useGetMe` 구독만 하면 됨
- ✅ useState, useMutation, useQuery 모두 가능
- ✅ 이벤트 핸들러 작성 가능
- ❌ 직접 API 함수 호출 금지 (반드시 Hook 경유)

#### 로컬 상태 관리 — `useState` 우선 · `useReducer` 조건부 권장

webAdmin 의 표준은 `useState`. 단, 아래 조건이 **모두** 충족되는 복합 상태에서는 `useReducer` + discriminated union actions 를 사용한다.

> **성능 최적화 목적이 아님** — React 18+ automatic batching 으로 같은 이벤트 핸들러 내 여러 `setState` 도 1 render 로 합쳐지므로 `useState` 11개와 `useReducer` 1개의 **렌더 횟수는 동일**. `useReducer` 의 이점은 **상태 결합도·테스트 가능성·타입 안전성** 이다.

| 조건 | 기준 |
|------|------|
| 강하게 결합된 상태 필드 | **7개 이상** + 한 액션이 여러 필드를 원자적으로 갱신해야 함 |
| 원자적 복합 액션 | `MOVE`, `DELETE_SELECTED`, `SYNC` 등 한 액션이 2+ 필드를 동시에 갱신하며 갱신 로직이 서로 의존적 (예: `newOnes` 계산 결과를 다른 필드 update 에 재사용) |
| 순수 함수 단위 테스트 가치 | reducer 가 컴포넌트 외부 순수 함수로 분리되어 `reducer(state, action)` 직접 호출하는 단위 테스트 가능 |
| Action 명시성 | `dispatch({ type: 'MOVE_TO_SCHEDULE', filteredAll })` 가 핸들러 외부에서 사전 계산 + N개의 setState 콜백 chain 보다 의도 명확 |

**적용 사례 — 참가자 이중 패널 (`useParticipantDualPanel`)**:
- `features/event/schedule/useParticipantDualPanel.ts` — `PersonnelManagementModal`·`OptionScheduleTargetModal` 이 공유. (구 `modalUiReducer`는 제거됨.)
  - `trackAvailable: true` — 좌측 `availableParticipants` 추적(일반 일정 참가자 등록·옵션세트 Target **등록** 탭)
  - `trackAvailable: false` — 좌측은 `allParticipants` 고정(목록 「접수 대상자 정보」 수정)
  - 행 키 `userCode` (`participantRowKey` / `participantListKey` — Target API는 `userClientNo` 미제공)
  - `handleMoveToSchedule` / `handleDeleteSelected`: 이동·삭제 시 양측 패널·선택 Set 원자 갱신
  - `mergeSelectedIntoSchedule`(`scheduleParticipantUtils.ts`): `PersonnelManagementModal` confirm 시 좌측 미이동 선택을 우측에 병합
  - `resetSelectionsAndFilters` / `resetPanelData`: `new Set()`·`[]` 로 초기화(새 참조라 React bailout 안 됨). 공통 셸 `ParticipantDualPanelModal` 의 닫힘 리셋 effect 는 이 비멱등성 때문에 **`open` 전이에만 의존**하고 `onReset` 은 ref 로 호출한다 — deps 에 비memo `onReset` 을 넣으면 무한루프(ARCHITECTURE §11). 회귀 가드: `ParticipantDualPanelModal.test.tsx`·`PersonnelManagementModal.test.tsx`

**컴포넌트 분리 vs `useReducer` 선택 기준**:
- 상태가 응집(cohesion)되어 한 부모가 동기화 책임을 가져야 한다면 **`useReducer`**
- 상태가 분리 가능하면 **컴포넌트 분리**(자식별 `useState`) 우선

**금지 패턴**:
- 1~6개 필드의 단순 상태에 `useReducer` 사용 (불필요한 보일러플레이트)
- reducer 내부에서 사이드이펙트 (API 호출·`new Date()`·`Math.random()`) 사용
- 전역 상태 대용으로 useReducer 사용 — 전역은 **Zustand**만

---

### 📁 `widgets` (Layout Components)

**용도**: 레이아웃 조합 컴포넌트 (`Header`, `Sidebar`, `Footer` 등)

- 세션·도메인 액션은 features 훅을 호출만 한다 (예: 로그아웃은 `useLogout` — 세션 API + 스토어 정리). 구현 정본: `src/widgets/header/Header.tsx` 등 실제 소스.

---

### 📁 `routes` (Pages)

**용도**: 라우터 페이지 — `createFileRoute` + features/widgets 컴포넌트 조합만 수행

**규칙:**
- ✅ 레이아웃 구성만 담당
- ✅ features, widgets 컴포넌트 조합
- ❌ 비즈니스 로직 작성 금지
- ❌ 직접 API 호출 금지

---

## 5. 실전 예시

shared/ui 컴포넌트의 실제 구현(cva variant·forwardRef·`cn()` 병합)은 **소스가 정본**이다 — 이 문서에 소스 통째 복제를 두지 않는다(드리프트 방지).

| 패턴 | 정본 파일 |
|------|-----------|
| Button (variant·size·forwardRef) | `src/shared/ui/button.tsx` + `src/shared/ui/styles/button.variants.ts` |
| Input 계열 (error·label·용도별 분리) | `src/shared/ui/input.tsx`·`input-password.tsx`·`input-number.tsx` 등 + `styles/input.variants.ts` |

새 shared/ui 컴포넌트는 위 파일의 **cva variant 정의 + forwardRef + `cn()` 병합** 패턴(§2 도구·§1 규칙)을 그대로 따른다.

---

## 6. PR 전 체크리스트

### ✅ 컴포넌트 체크리스트

- [ ] 모든 컴포넌트가 Arrow Function으로 작성되었는가?
- [ ] displayName이 모든 export 컴포넌트에 명시되었는가?
- [ ] `shared/ui` 컴포넌트에 forwardRef가 적용되었는가?
- [ ] Props 타입이 Interface로 정의되었는가?
- [ ] Custom Hook이 적절히 분리되었는가?
- [ ] 컴포넌트 파일이 300줄 이하인가? (모달 5개 이상 혼재 시 각 모달 파일 분리)
- [ ] mutation hook이 `useMutation({ onError })` 콜백 대신 wrapper 함수 패턴을 사용하는가?
- [ ] 컴포넌트 파일이 React 컴포넌트만 export하는가? (Fast Refresh 규칙: 타입·상수·셀 렌더러는 `*Columns.tsx`로 분리)
- [ ] useCallback deps 배열이 완전한가? (`react-hooks/exhaustive-deps` 경고 없음)
- [ ] debounce 함수를 사용한다면 `useEffect` + `.cancel()` 패턴으로 메모리 누수를 방지하는가?
- [ ] API 호출 중 로딩 상태(`isSubmitting` 또는 `isPending`)가 UI에 반영되는가?
- [ ] `console.error`가 DEV 환경 가드로 감싸져 있는가?
- [ ] cn() 유틸을 사용하여 className을 병합했는가?
- [ ] cva()로 variant 시스템이 구축되었는가? (Primitives)
- [ ] any 타입을 사용하지 않았는가?
- [ ] console.log가 제거되었는가?
- [ ] `@/` alias를 사용하여 import 했는가?

### ✅ 스타일 체크리스트

- [ ] Tailwind CSS만 사용했는가?
- [ ] Typography·spacing은 **`fe/webAdmin/tailwind.config.js`** + design-token 프리셋에 정의된 클래스를 사용했는가?
- [ ] 가상 선택자는 `@layer components`에 정의했는가?
- [ ] Inline 스타일을 사용하지 않았는가?

### ✅ 빌드 및 테스트

- [ ] `pnpm build:admin:dev` (`fe` 루트 → `webAdmin` `build`) 또는 `webAdmin`에서 `pnpm build` / `pnpm build:prod` 성공하는가?
- [ ] TypeScript 에러가 없는가?
- [ ] ESLint 경고가 없는가?

---

## 7. DataGrid 사용 가이드

### 7.1 DataGrid란?

DataGrid는 **TanStack Table v8 기반** 테이블 컴포넌트입니다. 기본은 Tailwind className이며, 열 너비·sticky inset·행 호버 밑줄 그라데이션 등은 **인라인 `style`**을 일부 사용한다(§7.4 행 호버 밑줄 참고).

**특징**:
- `shared/components/data-grid.tsx` 등 — `@/shared/components/data-grid`에서 import (`shared/ui` 아님)
- 컬럼 고정(sticky pinning), 정렬, 페이지네이션, 행 선택(단일/다중), 체크박스 비활성화(`disabledKeys`) 지원
- **단일 테이블 + sticky thead** 구조: `<thead className="sticky top-0 z-[2]">`로 헤더 고정. 스크롤 컨테이너(`data-grid-scroll`)에는 `index.css` `@layer components`에서 스크롤바 트랙 색상을 `bg-muted`에 맞춰 시각적으로 연결
- **행 브라우저 레벨 가상화**: `<tr className="[content-visibility:auto] [contain-intrinsic-size:53px]">` — `virtualized` prop 없이도 off-screen 행의 paint/style을 브라우저가 자동 스킵
- 참고: https://tanstack.com/table/v8/docs/framework/react/examples/column-pinning-sticky

### 7.2 통합 구조

```typescript
import { DataGrid, type DataGridColumn } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
```

**파일 구조**:
```
shared/components/
├── data-grid.tsx        # DataGrid (TanStack Table 래퍼 + readFormat 처리)
└── data-grid-empty.tsx  # 빈 상태 컴포넌트

shared/lib/
├── format.ts           # 날짜·숫자·전화 포맷 + 날짜 연산 (`formatDate`, `getLocalCalendarYearRange`, `toYmd` 등)
├── fieldErrorUtils.ts  # RHF → `FieldError` / Input (`getFieldErrors`, `hasFieldError`, `fieldErrorId`)

app/providers/
└── CommonCodeProvider.tsx  # 로그인 시 공통코드 fetchCommonCodes → store 적재
```

**readFormat 지원 값**: `'date'` · `'number'` · `'percent'` · `'string_removeZero'` · `'tel'` · `'OFFICE_POSITION'` · `'OFFICE_DUTY'` · `'GENDER'` 등 (공통코드 타입명 UPPER_SNAKE_CASE)

> **공통코드 치환**: `readFormat: 'GENDER'` 등 공통코드 타입명을 지정하면 codeId를 codeName으로 자동 치환. `CommonCodeProvider`가 앱에서 store 적재 → DataGrid가 `useCommonCodeStore`를 직접 구독.

### 7.3 기본 사용법

`columns`는 `useMemo`로 안정화한 `DataGridColumn[]`(정의는 §7.4). 페이지네이션은 두 가지 배선만 다르다.

```tsx
import { DataGrid, type DataGridColumn } from '@/shared/components/data-grid'
import { DEFAULT_PAGE_SIZE } from '@/shared/constants/pagination'

// 클라이언트 페이지네이션 — totalCount 생략(data 길이로 슬라이스)
<DataGrid data={data} columns={columns} pageable sortable pageSize={DEFAULT_PAGE_SIZE} />

// 서버 페이지네이션 — useListPagination(pageSize 자동 관리) + totalCount/skip/onPageChange
const { pageSize, skip, handlePageChange } = useListPagination()
<DataGrid data={data} columns={columns} pageable totalCount={totalCount} skip={skip} onPageChange={handlePageChange} pageSize={pageSize} />
```

### 7.3.1 Props·옵션 레퍼런스 (정본: `shared/components/data-grid.tsx`)

> 모든 props/옵션과 기본값. 소스가 정본이며, 변경 시 이 표를 갱신한다.

**`DataGridProps<T>`**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `data` | `T[]` | — | 행 데이터(필수) |
| `columns` | `DataGridColumn<T>[]` | — | 컬럼 정의(필수). **반드시 `useMemo`로 참조 안정화** (불안정 시 정렬·resize 등 내부 상태 초기화) |
| `pageable` | `boolean` | `true` | 페이지네이션 표시·클라이언트 슬라이스 |
| `pageSize` | `number` | `10` | 페이지 크기 |
| `sortable` | `boolean` | `true` | 전역 정렬(컬럼 `sortable`로 개별 override) |
| `selectable` | `boolean \| { enabled; mode?: 'single'\|'multiple' }` | — | 선택 열. `selectedKey` 전달 시 자동 `single` |
| `totalCount` | `number` | — | 서버 페이지네이션 전체 건수. 생략 시 `data` 길이로 클라이언트 슬라이스 |
| `skip` | `number` | 내부 상태 | 서버 페이지네이션 offset(controlled) |
| `sort` | `{ field; dir }[]` | — | controlled 정렬 상태 |
| `onPageChange` | `(e: DataGridPageChangeEvent) => void` | — | `{ skip, take }` |
| `onSortChange` | `(e: DataGridSortChangeEvent) => void` | — | `{ sort: { field, dir }[] }` |
| `onSelectionChange` | `(e: DataGridSelectionChangeEvent<T>) => void` | — | `{ selectedRows, dataItems }` |
| `onHeaderSelectionChange` | `(e: DataGridHeaderSelectionChangeEvent) => void` | — | `{ checked }` 전체선택 |
| `selectedKeys` | `ReadonlySet<string>` | — | 다중 선택 — `dataItemKey` 값 집합(권장) |
| `selectedKey` | `string \| null` | — | 단일 선택 편의 prop(자동 `mode:'single'`). `selectedKeys` 우선 |
| `disabledKeys` | `ReadonlySet<string>` | — | 체크박스 비활성 행 키(전체선택서도 제외) |
| `selectedField` | `string` | `'selected'` | 레거시 — 행 객체 선택 플래그 필드명 |
| `dataItemKey` | `string` | `'id'` | 행 식별 키(= TanStack rowId) |
| `isLoading` | `boolean` | `false` | 절대배치 `LoadingSpinner` 오버레이(레이아웃 유지) |
| `children` | `ReactNode` | `<DataGridEmpty />` | 빈 상태 커스텀 |
| `accordion` | `boolean` | `false` | 행 확장(아코디언) 열 추가 |
| `accordionColumnWidth` | `number` | `40` | 아코디언 토글 열 너비(px) |
| `accordionIconSize` | `number` | `20` | 아코디언 화살표 크기(px) |
| `renderExpandedContent` | `(row: T) => ReactNode` | — | 확장 영역 렌더(소비처서 `useCallback` 권장) |
| `onRowClick` | `(e: DataGridRowClickEvent<T>) => void` | — | 행 클릭/Enter·Space. 부여 시 `<tr tabIndex=0>` |
| `rowTestId` | `string` | — | 데이터 행 `<tr>` test id(E2E·a11y) |
| `bordered` | `boolean` | `false` | 모든 셀 좌우 테두리 |
| `borderless` | `boolean` | `false` | 외곽 테두리 제거(이중 테두리 방지) |
| `emptyNoBorder` | `boolean` | `false` | 빈 상태 `border-b` 생략 |
| `overflowVisible` | `boolean` | `false` | 루트 overflow-visible + 콘텐츠 높이 확장(내부 스크롤 없음) |
| `resizable` | `boolean` | `false` | 컬럼 너비 드래그 리사이즈 |
| `roundedTop` | `boolean` | `false` | `bordered`와 함께 상단 모서리 rounded |
| `virtualized` | `boolean` | `false` | 가상 스크롤(대규모 목록). hover-underline·accordion 확장 비활성 |
| `style` / `className` | `CSSProperties` / `string` | — | 루트 컨테이너 스타일 |

**`DataGridColumn<T>`**

| 필드 | 타입 | 설명 |
|------|------|------|
| `field` | `string` | 데이터 키(필수) |
| `title` | `string` | 헤더 라벨(생략 시 `field`) |
| `width` | `number` | 열 너비(px, 기본 120) |
| `cell` / `cells.data` | `(p: DataGridCellProps<T>) => ReactNode` | 커스텀 셀(`cells.data` 우선) |
| `headerCell` | `() => ReactNode` | 커스텀 헤더 |
| `sortable` | `boolean` | 개별 정렬 override |
| `locked` | `boolean \| 'left' \| 'right'` | sticky 고정(좌/우) |
| `ellipsis` | `boolean` | 말줄임 + `title` 속성 |
| `className` | `string` | `td`에만 적용(헤더 제외) |
| `readFormat` | `string` | 표시 형식/공통코드 치환(§7.5 #2) |

> **내부 구조**: 비가상(`MemoDataRow`)·가상(`MemoVirtualRow`) 행 모두 셀 렌더는 공유 헬퍼 `renderGridCell()`을 사용한다. 가상 행은 아코디언 확장 강조가 없으므로 `isExpanded: false`로 호출한다.

### 7.4 주요 기능·주의사항·소비처

> 행 호버·`readFormat`·선택 기능 함정·컬럼 고정·가상 스크롤 등 기능 상세, 주의사항, 소비처 목록은 [`.claude/knowledge/webadmin.md` §DataGrid 기능 상세](../../.claude/knowledge/webadmin.md) 참조 (MR 리뷰용). 기본 사용법·Props 는 §7.3.

## 8. Pagination (`@/shared/ui/pagination`)

**1-based** 커스텀 페이지네이션 — `currentPage`·`onPageChange` 모두 1부터. Props 전체는 소스 `PaginationProps` 정본(`maxPageButtons` 기본 9 — 고정 블록 1~9/10~18…). 서버 페이지네이션 = `useListPagination().goToPage` → `onPageChange`, `totalPages = Math.ceil(totalCount / pageSize)`.

**주의(소스에 안 드러남)**:
- `currentPage={0}`(0-based) → 첫 페이지 버튼 비활성 안 됨 = 동작 오류
- DataGrid 내장 페이지네이션(`pageable`)과 **혼용 금지** — 이 컴포넌트는 DataGrid 외부 별도 UI 전용
- `useListPagination`의 `handlePageChange`(DataGrid 내장용) ≠ `goToPage`(이 컴포넌트용) — 혼용 금지

---

## 9. 말줄임 + 툴팁 패턴

한 줄 말줄임(`truncate`) + 호버 툴팁 표시는 **컨텍스트에 따라 두 가지 패턴**을 사용한다.

| 컨텍스트 | 패턴 | 이유 |
|----------|------|------|
| DataGrid 셀 (대량 mount) | 컬럼 `ellipsis: true` (네이티브 `title` 자동) | Radix Tooltip 트리의 mount/unmount 비용이 가상화 환경에서 과도함 |
| 헤더·카드·패널 등 비-그리드 | Radix `<Tooltip>` 직접 사용 | 소수 mount → Radix 스타일 툴팁 적용 |

### 9-A. DataGrid `ellipsis: true` — 그리드 셀 말줄임·툴팁

단순 필드 값·`readFormat` 변환만 필요한 말줄임 셀은 **커스텀 `cells.data` 없이** `ellipsis: true`만 선언한다. DataGrid가 `overflow-hidden overflow-clip text-ellipsis whitespace-nowrap` + 네이티브 `title` + 빈 plain 값 `-` 표시를 자동 처리한다.

```tsx
// ✅ 참가자명 — entities/event/member/ui/MemberListColumns.tsx
{
  field: 'name',
  title: '참가자명(별명)',
  width: 140,
  locked: true,
  ellipsis: true,
  className: 'text-body-4 text-gray-4',
}

// ✅ 조직명 — features/company/group/list/ui/GroupListColumns.tsx
{ field: 'orgnzName', title: '조직명', width: 240, ellipsis: true }
```

커스텀 셀(복합 JSX·Badge·버튼 등)이 꼭 필요할 때만 `<span title={...}>` 인라인 패턴을 쓴다.

### 9-B. Radix Tooltip — 비-그리드 말줄임

헤더·타이틀·카드·패널 등 **그리드 셀이 아닌 곳**에서 말줄임 + 툴팁이 필요하면 Radix `<Tooltip>`을 직접 사용한다.

`Tooltip` 래퍼가 기본 `inline-flex` div로 감싸지므로, **`className="block w-full min-w-0"`을 반드시 전달**해야 `truncate`가 동작한다.

```typescript
import { Tooltip, TooltipContent, TooltipTrigger } from '@/shared/ui/tooltip'
```

```tsx
// ✅ 비-그리드 — 페이지 타이틀, 카드 헤더, 패널 텍스트 등
<Tooltip delayDuration={200} className="block w-full min-w-0">
  <TooltipTrigger asChild>
    <span className="block min-w-0 w-full truncate text-title-1">{clientName}</span>
  </TooltipTrigger>
  <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
    {clientName}
  </TooltipContent>
</Tooltip>

// flex 컨테이너 안에서 사용 — 래퍼에 flex-1 min-w-0 필수
<div className="flex items-center justify-between gap-4">
  <div className="flex-1 min-w-0">
    <Tooltip delayDuration={200} className="block w-full min-w-0">
      <TooltipTrigger asChild>
        <span className="block min-w-0 w-full truncate text-title-6">{title}</span>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="max-w-[360px] break-words !p-4">
        {title}
      </TooltipContent>
    </Tooltip>
  </div>
  <div className="shrink-0 flex gap-2">
    {/* 버튼·배지 등 우측 고정 요소 */}
  </div>
</div>

// ❌ DataGrid ellipsis 패턴을 비-그리드 위치에 사용 — 금지 (Radix Tooltip 사용)
<h1 className="mt-4">
  <span title={clientName} className="block truncate text-title-1">{clientName}</span>
</h1>
```

`text`가 빈 문자열이면 툴팁 내용도 비게 되므로 `?? ''`로 폴백하거나 조건부 렌더링을 사용한다.

---

## 10. 폼 일괄 비활성 (`<fieldset disabled>`) 패턴

권한·상태에 따라 폼 전체를 일괄 disabled 처리할 때는 native `<fieldset disabled>` 가 표준이다. HTML 표준이라 내부의 `<input>` / `<button>` / `<select>` 같은 폼 컨트롤을 자동으로 비활성화한다. PII 마스킹 가드, 권한별 읽기 전용 모드 등에 사용.

```tsx
<form onSubmit={...} noValidate>
  <fieldset disabled={!enabled} className="m-0 p-0 border-0 space-y-8">
    <Input id="name" {...field} />
    <SelectBox items={options} value={value} onChange={onChange} />
    <Button type="submit">저장</Button>
  </fieldset>
  {/* enabled와 무관한 버튼은 fieldset 밖에 둠 */}
  <Button type="button" onClick={onListClick}>목록보기</Button>
</form>
```

### ⚠️ fieldset disabled가 차단하지 못하는 컴포넌트

내부 구조가 native form control이 아닌 컴포넌트는 fieldset disabled의 영향을 받지 않는다. 명시적으로 `disabled` prop을 전달해야 한다.

| 컴포넌트 | 내부 구조 | 처리 |
|----------|-----------|------|
| `<Input>` / `<InputEmail>` / `<InputTel>` / `<InputNumber>` | native `<input>` | fieldset 자동 차단 ✅ |
| `<Button>` | native `<button>` | fieldset 자동 차단 ✅ |
| `<SelectBox>` (combobox) | PopoverTrigger asChild + native `<Button>` | fieldset 자동 차단 ✅ |
| `<GooglePlaceInput>` | 내부 `<Input>` 사용 | fieldset 자동 차단 ✅ |
| **`<RadioCardGroup>`** | **`<div>` + onClick** | **fieldset 무시 → 명시 `disabled` prop 필수** |

```tsx
// ❌ fieldset disabled만 — RadioCardGroup은 클릭 차단 안 됨
<fieldset disabled={!enabled}>
  <RadioCardGroup items={options} value={v} onChange={set} />
</fieldset>

// ✅ 명시 disabled prop 전달
<fieldset disabled={!enabled}>
  <RadioCardGroup items={options} value={v} onChange={set} disabled={!enabled} />
</fieldset>
```

`<Popup>` 의 confirm/cancel 버튼처럼 fieldset 밖에 있는 컨트롤도 동일 — `confirmDisabled={!enabled}` 등 prop 으로 직접 전달.

---

## 📚 참고 문서

- [FSD 아키텍처 가이드](./ARCHITECTURE.md)
- [개발 환경 구축 가이드](./SETUP-GUIDE.md)
- [design-token README](../../packages/design-token/README.md) - 공유 API, Tailwind 프리셋, 타입

