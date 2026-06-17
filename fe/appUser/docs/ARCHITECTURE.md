# moggoji 아키텍처 문서

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md).
>
> 참가자 모바일 앱 (React Native + Expo SDK 55). **코드 정본은 소스** — 이 문서는 구조·규칙·플로우를 기술하고, 예시는 최소화한다(코드 컨벤션 예시는 [CONVENTION.md](./CONVENTION.md), 컴포넌트 API는 [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md)).

---

## 1. 개요 · 핵심 원칙

**Light FSD** (전체 FSD에서 `widgets`·`routes` 레이어 제외, RN에 맞게 이식).

1. 레이어: `app → features → entities → shared` (+ `core` 플랫폼 추상화, 독립)
2. **단방향 의존성**: 상위만 하위 참조
3. **sub-feature 구조**: features 내 도메인별 sub-feature 디렉터리, 공유 파일은 feature 루트 flat
4. **에러·성공 처리는 feature 훅 내부** (`try/catch`·`toast`·`showConfirm` 등 — UI 직접 작성 금지)

## 2. 기술 스택

| 항목 | 기술·버전 |
|------|-----------|
| 프레임워크 | React Native 0.83.4 · Expo SDK 55 · React 19.2.5 · TS 5.9.3 |
| 라우터 | Expo Router 55 (파일 기반) |
| 상태 | TanStack Query v5 (서버) · Zustand v5 (클라이언트) |
| 스타일 | NativeWind v4 + Tailwind 3 + `@repo/design-token` |
| 폼 | React Hook Form 7 + Zod 4 |
| HTTP·저장소 | Axios 1.17.0 · AsyncStorage + SecureStore |
| UI 인프라 | @gorhom/bottom-sheet · @shopify/flash-list · expo-image · react-native-keyboard-controller · expo-haptics |

## 2-A. Provider 계층 구조

`app/_layout.tsx` 루트 Provider 중첩:

```
GestureHandlerRootView          ← 최상단 필수 (bottom-sheet 드래그 제스처 루트)
└ ErrorBoundary
  └ KeyboardProvider (preserveEdgeToEdge)   ← Android edge-to-edge 호환
    └ QueryClientProvider
      └ BottomSheetModalProvider            ← QueryClient 안 (시트 내부 useQuery 가능)
        └ RootLayoutContent  = ThemeProvider(navigationTheme, 배경=토큰 흰색) ⊃ Stack·StatusBar·useOtaUpdates
                              + ToastProvider·AlertProvider·SystemErrorPage·NumericKeyboardAccessory (Stack 밖 오버레이)
```

이 순서는 **불변** — 각 Provider의 위치 제약(주석)이 곧 규칙이다.

## 2-B. UX 인프라 공통 컴포넌트 (`shared/components`·`shared/lib`)

| 모듈 | 용도 |
|------|------|
| `AppBottomSheet` / `ScreenBottomSheet` | 모달 / 비모달(지도 위 고정) 바텀시트 — `@gorhom/bottom-sheet` 래퍼 |
| `AppList` | FlashList v2 래퍼 (`isLoading`·`emptyComponent` 내장, `FlatList` 대체) |
| `AppImage` | expo-image 래퍼 (캐싱·blur hash) |
| `SystemErrorPage` | NETWORK/5xx 풀스크린 오버레이 (app/_layout 마운트) |
| `haptic` | expo-haptics 래퍼 (`Haptics.*` 직접 호출 금지) |
| 탭바 숨김·패딩 | `shared/lib/tabBarVisibility.ts` `shouldHideAppTabBar` 단일 출처 — 탭바 `position:absolute`, 라우트별 `display:none` 선언적 적용. 화면 수동 패딩·명령형 숨김 금지 |

## 3. Light FSD 아키텍처

```
app/          Expo Router 라우팅 + 초기화
src/core/     플랫폼 추상화 (storage·deviceId, 도메인 로직 없음)
src/entities/ 도메인 모델 (strict read-only)
src/features/ 비즈니스 기능 (sub-feature)
src/shared/   공통 (ui·components·api·config·stores·hooks·lib)
```

- `features` → `entities`·`shared`·`core` import 가능
- `entities` → `shared`·`core`만 (features import 금지)
- `shared` → features·entities import 금지
- 공유 패키지(`@repo/*`)는 모노레포 `fe/packages/` (§10)

## 4. 실제 폴더 구조

> 디렉터리·서브도메인 레벨 + 설계 의도 주석만. **전체 파일 목록은 소스가 정본** (`appUser/` 트리). 자주 쓰는 경로는 [CLAUDE.md](../CLAUDE.md) §자주 쓰는 경로.

```
appUser/
├── app/                          # Expo Router 라우팅 (파일=URL)
│   ├── _layout.tsx               # 루트 Provider 트리 (§2-A) + SplashScreen·OTA
│   ├── index.tsx                 # 진입 (온보딩/권한 → 로그인/홈)
│   ├── (auth)/                   # 비인증 (Stack): login·sign-up·find-*·reset-pw·select-org(Step2)·login-step/(Step3~5)·invite/[clientNameEnglish]·terms-reagree(약관 재동의 게이트)
│   └── (app)/                    # 인증 (Tabs 4개 + 가드)
│       ├── today/  events/  noti/  myinfo/   # 각 탭 = Stack
│       └── ※ today/events/... 는 events 화면의 미러 라우트 (§6.3) — 본체는 features/event/schedule/route/
│
├── src/
│   ├── core/                     # 플랫폼 추상화 (도메인 로직 금지): deviceId.ts · storage.ts(AsyncStorage+SecureStore)
│   ├── features/                 # 비즈니스 기능 (sub-feature 구조, §5.2)
│   │   ├── auth/                 # login·signup·find·invite·select-org(Step2)·login-step(Step3~5) + validation·signupStore·useHeartbeat
│   │   ├── event/               # list·detail·schedule sub-feature (데이터·매퍼·페이지는 entities/event 로 승격)
│   │   │   └── schedule/route/   # 라우터 의존 컴포지션 (events·today 미러 공유 본체)
│   │   ├── today/                # TODAY 홈 (HomePage 상태분기) + transport/ + Weather
│   │   ├── myinfo/               # profile·phone-change·password-change·org·settings·pending-events
│   │   └── notification/  invitation/  onboarding/   # 알림 · 초대 딥링크 · 온보딩/부팅
│   │
│   ├── entities/                 # strict read-only (조회·타입·도메인 UI·순수 캐시 유틸. useMutation·useAlert 금지)
│   │   ├── event/                # 최대 도메인 — 매퍼·queryKeys·조회 훅·ui/. uniformMutation.ts=단체복 공유 단일출처(순수 유틸)
│   │   └── notification/  terms/  user/   # types·notiLanding(랜딩 resolver) · 약관 정적본문 · base(queryOptions·roleBadge·useGenderOptions)
│   │
│   └── shared/                   # 공통 (도메인 지식 없음, 전 디렉터리 배럴 없음)
│       ├── api/(setup·queryClient)  config/(api·env·theme)  constants/  providers/  stores/  hooks/  lib/
│       ├── ui/                   # 순수 UI 프리미티브 20개 (text variant 필수·button·input·field·card·badge 등)
│       └── components/           # 로직 포함 조합 17개 (popup·app-bottom-sheet·notice-bottom-sheet·app-list·*-provider·sms-auth 등)
│
├── tailwind.config.js (preset.native.cjs) · app.config.js (app.json 없음) · eas.json
```

## 5. 레이어별 책임과 규칙

### 5.1 core/ — 플랫폼 추상화
네이티브 API를 어댑터 패턴으로 감싼다 (`authStorage` 등). 도메인 로직 금지.

### 5.2 features/ — 비즈니스 기능
sub-feature 디렉터리 + `ui/`. `model/`·`hook/` 서브디렉터리 금지(flat).

| 종류 | 위치 | 역할 |
|------|------|------|
| API 훅(조회) | `features/*/use{Domain}*.ts` (루트 flat) | `useQuery` 조회. features 간 공유 자산은 `entities/{domain}/`으로 승격 |
| API 훅(변경) | `features/*/{sub}/use{Action}.ts` | `useMutation` |
| 페이지 훅 | `features/*/{sub}/use{Sub}Page.ts` | 여러 훅 조합 + 로컬 상태 |
| ui | `features/*/ui/*.tsx` | 훅 결과 렌더만 (try/catch·API 직접 호출 금지) |

> 훅이 액션/에러를 소유, UI는 결과만 사용. 복잡 플로우는 `useCallback`+`useState`, 단순 CRUD는 `useMutation`(§12). 예시·import 규칙은 [CONVENTION.md](./CONVENTION.md) §2.4·§4.

### 5.3 entities/ — 도메인 모델 (strict read-only)

**구성** (파일 목록은 §4 / 소스 정본): `event/`(최대 도메인 — 매퍼·queryKeys·조회 훅·`ui/`. `uniformMutation.ts`=단체복 변경 공유 단일출처, 순수 캐시 유틸), `notification/`(types·`notiLanding` 랜딩 resolver), `terms/`(약관 정적 본문), `user/`(base — `queryOptions`·`roleBadge`·`useGenderOptions`).

**규칙**:
- **strict read-only** (webAdmin 동일) — 조회(GET)·타입·도메인 UI·순수 캐시 유틸(`invalidate*`)만. **`useMutation`·`useAlert` 금지**. mutation은 features 소유, entities/ui는 `onXxx` 콜백 prop으로 위임받는다(예: `ScheduleActionButton.onUpdateUniform`). features 간 공유 mutation은 cross-feature import 금지로 도메인별 얕은 hook 복제 + entities 공유 단일출처(`uniformMutation.ts`).
- `features`·`widgets` import 금지. `features`는 entities 타입/훅/UI import 가능.
- 라우터 의존 컴포지션(미러 라우트 본체)은 `features/event/schedule/route/` (페이지격, §6.3).

### 5.4 shared/ — 공통 레이어
도메인 지식(Event·User 등) 금지. features·entities import 금지. `shared/ui`=순수 프리미티브, `shared/components`=로직 포함 조합. **전 디렉터리 배럴 없음** — 소스 파일 경로 직접 import (§11).

## 6. Expo Router 라우팅 구조

파일=URL. 그룹 `(auth)`(비인증)·`(app)`(인증, Tabs 4개). 가드는 `(app)/_layout.tsx`에서 `useIsAuthenticated()`/`useIsAuthLoading()` → 미인증 시 `<Redirect href="/(auth)/login" />`.

### 탭 구조 (4개)

```
events  → 목록·상세·일정([scheduleId])·옵션·일정세부(detail/[detailId])·지도
today   → 홈 · transport(배차·인원체크) · events/... 미러 라우트(아래)
noti    → 알림
myinfo  → 메인·pending-events·profile(edit·password-change)·org-change·settings(notifications·privacy·terms·withdrawal)
```

**미러 라우트 (§6.3)**: `TodaySchedule`에서 진입한 일정 화면을 today stack 안에 두기 위한 `today/events/[id]/schedule/...` 경로 (iOS 스와이프-뒤로 자연 pop). **본체는 `features/event/schedule/route/Schedule*Route.tsx` 한 곳**, events·today 라우트 파일은 `tabOrigin='events'|'today'` prop 한 줄짜리 wrapper.

### 네비게이션
동적 경로는 `toHref()` (`@/shared/lib/router`) — `as any` 금지. 상세는 [CONVENTION.md §9](./CONVENTION.md).

## 7. 상태 관리 구조

| 상태 | 도구 | 위치 |
|------|------|------|
| 서버 데이터 | TanStack Query | `features/*/use*.ts` (루트 flat) |
| 전역 UI(인증·알림) | Zustand | `shared/stores/` (authStore·alertStore·toastStore) |
| feature 전용 | Zustand | `features/*/*Store.ts` |
| 로컬 UI(폼·토글) | useState | 컴포넌트 / 페이지 훅 |

- **queryKey**: 도메인별 `queryKeys.ts` 상수 (features 공유 자산은 `entities/{domain}/queryKeys.ts`로 승격). 고정키 `SCREAMING_SNAKE`, 팩토리 `camelCase`. 상세 규칙·예시 [CONVENTION.md §7](./CONVENTION.md).
- **Zustand**: 셀렉터로 필요한 값만 구독. 비컴포넌트(mutation 콜백·useCallback)는 `useStore.getState()`.
- QueryClient 기본: `staleTime` 0 + `refetchOnMount: 'always'` (항상 fresh — 캐시는 훅별 opt-in), `retry` 1, `refetchOnWindowFocus: false`. mutation 에러는 전역 `MutationCache.onError` (`.claude/knowledge/conventions.md` §mutation).

## 8. 인증 플로우

### 8.1 앱 진입
`app/_layout.tsx` → `authStorage.getToken()` → `setAuthenticated` → SplashScreen 숨김. `app/index.tsx`에서 `isLoading`→스피너 / `isAuthenticated`→`/(app)/today` / 온보딩·권한 미완료→해당 화면 / else→`/(auth)/login`.

### 8.2 로그인 후 흐름 (Step 시스템)

Gateway `clientType` = `ENV.APP_PLATFORM`:

| 값 | URL | 처리 |
|----|-----|------|
| `app` (기본) | `/app/v1/...` | `getOrCreateDeviceId()` deviceId 전달. `applyAppLoginStepResult`가 stepNo 분기 |
| `web` | `/web/v1/...` | temp/access만 (`applyWebClientLoginResult`), Step 3~5 미사용 |

> 런타임 네이티브 판별은 `Platform.OS`+`expo-application`/`expo-crypto` (`core/deviceId.ts`): Web=UUIDv4, iOS=IDFV, Android=androidId 정규화.

`applyAppLoginStepResult(LoginStepResponseV1)` → **stepNo별 라우트**:
- `2` → `/(auth)/select-org` (회사 선택, tempToken)
- `3` → `login-step/participation` · `4` → `login-step/uniform` · `5` → `login-step/schedule`
- `99` → `/(app)/today` + `setAuthenticated(true)`. **단 stepData `termsReagreeRequired === true`** 면 `setAuthenticated` 전에 `/(auth)/terms-reagree` 로 replace (동의 완료 후 `useTermsReagree.onSuccess` 가 인증·redirect 수행)

로그아웃: `authStorage.clearToken()` + `authStore.reset()` → 가드가 `/(auth)/login` 리다이렉트.

### 8.3 Heartbeat
`useHeartbeat` (`features/auth/useHeartbeat.ts`) — `AppState`가 `active`로 **전환될 때만** `heartbeat()`(`@repo/api/auth`) 1회 호출. 인증 상태에서만, `(app)/_layout` 가드 내 1회 마운트. 실패 silent.

### 8.4 토큰 리프레시
`@repo/api` 응답 인터셉터가 JWT 만료(401/11XXX/92001) 감지 → silent refresh → 실패 시 `authStorage.clearAll()` + `useAuthStore.reset()` → 가드 리다이렉트. 동작 상세는 §10 「API 클라이언트 핵심 동작」 표.

## 9. API 호출 플로우

```
UI 이벤트 → feature 훅(try/catch) → @repo/api 모듈 함수 → getHttpClient(Axios) → Gateway
            (UI 직접 호출 금지)      apiPost/apiPostBlob/apiPostFormData    Bearer 자동·401 refresh
```

- URL: `setupApi({ clientType:'app' })` → `apiPost('/login')` = `POST /app/v1/login` (모듈은 endpoint 문자열만). webAdmin은 `/web/v1/...`.
- 에러 메시지: 서버 `message` 그대로 표시 — `getApiErrorMessage(error, '')` (`@/shared/config/api`, FE 폴백 없음 · 빈 message 는 `if(message)` 가드). 프론트 코드별 매핑 안 함.

## 10. 패키지 의존성 (`@repo/*`)

| 패키지 | 역할 | 비고 |
|--------|------|------|
| `@repo/api` | API 함수·타입·에러코드·URL 빌더 | 함수는 `@repo/api/<module>` 직접 import, 에러유틸은 `@/shared/config/api` 경유 |
| `@repo/design-token` | 토큰·NativeWind preset | `tokens` import, preset `preset.native.cjs` |
| `@repo/common-code` | 공통코드 store·hooks | `useCodeList` ([COMMON-CODE-GUIDE](./COMMON-CODE-GUIDE.md)) |
| `@repo/icons` | 공유 SVG (공통코드 매핑) | named import / `getCodeIcon`. 앱 전용은 `@assets` |

> 새 `@repo/api` 모듈 추가 시 `packages/api/package.json` `exports` 1곳만 (tsconfig `@repo/api/*` 와일드카드 자동 해석).

### API 클라이언트 핵심 동작 (`@repo/api` getHttpClient)

> 인터셉터·공개 API 경로(`PUBLIC_API_PATHS`)·refresh 동작 전수는 [`.claude/knowledge/appuser.md` §API 클라이언트 핵심 동작](../../.claude/knowledge/appuser.md) 참조 — 코드 정본은 `packages/api/src/`.

## 11. Import 규칙

- 경로 별칭(`tsconfig.json`): `@/*`→`src/*`, `@assets/*`→`assets/*`, `@repo/*`→`../packages/*` (정본은 소스 `tsconfig`).
- **No Barrel** (features·entities·shared 전부): `index.ts` 배럴 없음 — 실제 파일 경로 직접 import (`@/shared/ui/button` 등). 이유·예시 [CONVENTION.md §4·§5](./CONVENTION.md).
- import 정렬은 ESLint(`simple-import-sort`)가 자동.

## 12. 모범 사례 (mutation 표준)

```typescript
export const useUpdateProfile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { retryOnNetworkError: true }, // 에러는 전역 MutationCache.onError (서버 message 그대로 · FE 폴백 없음)
    mutationFn: (data) => updateProfile(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY }),
  })
}
// UI는 mutate/isPending만 (try/catch 금지). 라우트=toHref()(as any 금지), 리스트 key=item.id.
```

> 컨벤션·금지 패턴 전체 [CONVENTION.md](./CONVENTION.md), 컴포넌트·접근성 [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md), mutation 정본 [CLAUDE.md](../CLAUDE.md) §mutation 패턴.

---

## 부록 — 서버 API 유의사항

> 서버 계약 유의사항(필드명·mobileAuth·에러코드 등)은 [`.claude/knowledge/appuser.md` §서버 API 유의사항](../../.claude/knowledge/appuser.md) 참조 — 정본은 OpenAPI·`@repo/api`.