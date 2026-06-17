# appUser (moggoji/모꼬지) 프론트엔드 개발 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **대상 독자**: 프론트엔드 개발자
> **목적**: 프로젝트 인수인계 및 신규 기능 개발 가이드
> **프로젝트**: moggoji/모꼬지 (참가자 모바일 앱 — React Native + Expo)

---

## 목차

1. [프로젝트 개요](#1-프로젝트-개요)
2. [애플리케이션 진입 순서](#2-애플리케이션-진입-순서)
3. [feature 개발 패턴](#3-feature-개발-패턴)
4. [API 연동 패턴](#4-api-연동-패턴)
5. [폼 처리 패턴](#5-폼-처리-패턴)
6. [네비게이션 패턴](#6-네비게이션-패턴)
7. [에러 처리 패턴](#7-에러-처리-패턴)
8. [SVG 아이콘 사용법](#8-svg-아이콘-사용법)
9. [플랫폼별 분기 처리](#9-플랫폼별-분기-처리)
9-A. [바텀 시트 패턴 (AppBottomSheet)](#9-a-바텀-시트-패턴-appbottomsheet)
9-B. [리스트 패턴 (AppList)](#9-b-리스트-패턴-applist)
9-C. [Haptic 피드백 패턴](#9-c-haptic-피드백-패턴)
9-D. [Heartbeat 패턴 (useHeartbeat)](#9-d-heartbeat-패턴-useheartbeat)
10. [코드 컨벤션](#10-코드-컨벤션)
11. [자주 묻는 질문](#11-자주-묻는-질문)
12. [폼 검증 가이드 (Zod + RHF)](#12-폼-검증-가이드-zod--rhf)
13. [공통코드 사용 가이드](#13-공통코드-사용-가이드-repocommon-code)

---

## 1. 프로젝트 개요

### 1.1 기술 스택

| 항목 | 기술 |
|------|------|
| 프레임워크 | React Native + Expo SDK 55 |
| 라우팅 | Expo Router (파일 기반) |
| 서버 상태 | TanStack Query v5 |
| 클라이언트 상태 | Zustand v5 |
| 폼 | React Hook Form + Zod + @hookform/resolvers |
| 스타일 | NativeWind v4 + Tailwind CSS v3 |
| HTTP | Axios |
| 스토리지 | AsyncStorage + Expo SecureStore |
| 아키텍처 | Light FSD |

### 1.2 기본 구조

```
app/              ← Expo Router 라우팅
src/
├── core/         ← 플랫폼 추상화 (storage)
├── entities/     ← 도메인 모델 (event, notification, terms, user)
├── features/     ← auth, event, today, myinfo, notification, invitation, onboarding (flat 구조)
└── shared/       ← api, ui, stores, hooks, lib, config, providers
워크스페이스 패키지
├── @repo/design-token         ← 디자인 토큰 (Tailwind preset, RN theme)
├── @repo/api            ← API 클라이언트 (모든 모듈, 직접 import)
└── @repo/common-code    ← 공통코드 store · hooks (`useCodeList`/`fetchCommonCodes`)
```

### 1.3 API Gateway 패턴

moggoji는 `clientType: 'app'`을 사용합니다. webAdmin(`/web/v1/...`)과 구분돼 `buildApiUrl(ep)` → `/app/v1/{endpoint}`. 정본: `@/shared/config/api`(`buildApiUrl`).

---

## 2. 애플리케이션 진입 순서

### 2.1 전체 흐름

```
앱 시작 (Expo)
  ↓
app/_layout.tsx
  1. SplashScreen.preventAutoHideAsync()
  2. RootLayoutContent 마운트 → useColdStartAutoLogin() (저장 토큰으로 loginToken 재인증 → setAuthenticated)
  (Pretendard 폰트는 expo-font Config Plugin 으로 네이티브 빌드 단계에 임베드 — JS 측 useFonts 호출 없음)
  ↓
app/index.tsx → useBootFlow (features/onboarding/useBootFlow.ts)
  ├─ isLoading → ActivityIndicator
  ├─ isAuthenticated → Redirect /(app)/today
  ├─ SHOW_PERMISSION_GUIDE → PermissionGuidePage
  ├─ SHOW_ONBOARDING → OnboardingPage
  └─ Redirect /(auth)/login
  ↓
(auth) 그룹 — 비인증 화면 (Stack)
  └─ login, sign-up, find-id, find-pw, reset-pw, select-org 등

(app) 그룹 — 인증 화면 (탭)
  ├─ app/(app)/_layout.tsx — 인증 가드 체크
  │   ├─ isLoading → ActivityIndicator
  │   └─ !isAuthenticated → Redirect /(auth)/login
  └─ 탭: events, home(TODAY), noti, myinfo
```

### 2.2 QueryClientProvider 설정

기본 옵션(`staleTime` 0 + `refetchOnMount: 'always'` · `queries.retry: 1` · `refetchOnWindowFocus: false` · `mutations.retry: 0`) + 전역 `MutationCache.onError` 정본: `src/shared/api/queryClient.ts` (Provider 주입은 `app/_layout.tsx`).

---

## 3. feature 개발 패턴

### 3.1 구조

새 feature를 추가할 때는 아래 flat 구조를 따릅니다.

```
features/{domain}/
├── types.ts              ← 타입 정의 (entities re-export + feature-local)
├── {domain}.mock.ts      ← Mock 데이터 (API 연동 전)
├── use{Domain}List.ts    ← 목록 조회 (TanStack Query useQuery)
├── use{Domain}Detail.ts  ← 상세 조회
├── use{Action}.ts        ← 변경 액션 (useMutation)
├── use{Domain}Page.ts    ← 페이지 단위 상태 조합
└── ui/
    ├── {Domain}Page.tsx      ← 화면 컴포넌트
    └── {Domain}Card.tsx      ← 서브 컴포넌트
```

> **model/ hook/ 서브디렉토리 금지**: `model/`, `hook/` 서브디렉토리를 만들지 않습니다. 모든 파일은 feature 루트에 flat하게 위치합니다.

### 3.2 API 훅 vs 페이지 훅 분리 기준

| 종류 | 위치 | 내용 | 예시 |
|------|------|------|------|
| API 훅 | `features/*/*.ts` (루트 flat) | API 호출, mutation, 타입, validation, store | `useLogin`, `useEventListPage`, `useChangePassword` |
| 페이지 훅 | `features/*/use{Domain}Page.ts` | 여러 훅 조합, 페이지 로컬 상태 | `useEventDetailPage`, `useMyInfoPage` |

```typescript
// ✅ API 훅: useMutation + @repo/api 직접 import + onSuccess (에러는 전역 — 서버 message 그대로, FE 폴백 없음)
//    features/myinfo/profile/useUpdateProfile.ts
// ✅ 페이지 훅: 여러 훅 조합 + 페이지 로컬 상태 (mutation 직접 호출 X)
//    features/myinfo/profile/useProfileEditPage.ts
export const useProfileEditPage = () => {
  const { updateProfile, isPending } = useUpdateProfile()  // API 훅 위임
  const { data: profile } = useUserProfile()
  const [showGenderPopup, setShowGenderPopup] = useState(false)
  return { profile, isPending, updateProfile, showGenderPopup, setShowGenderPopup }
}
```

> 구현 정본: `features/myinfo/profile/useUpdateProfile.ts`(mutation·invalidate — 에러는 전역 위임, 서버 message 그대로) · `useProfileEditPage.ts`(조합).

### 3.3 페이지 라우트 파일과 feature 연결

```typescript
// app/(app)/myinfo/profile/edit/index.tsx — 라우트 파일은 feature UI 만 렌더 (로직 없음)
import { ProfileEditPage } from '@/features/myinfo/profile/ui/ProfileEditPage'  // sub-feature 절대경로
export default () => <ProfileEditPage />

// features/.../ui/ProfileEditPage.tsx — 같은 sub-feature 내부는 상대경로로 페이지 훅 import
import { useProfileEditPage } from '../useProfileEditPage'
```

> 규칙: 라우트 파일은 `@/features/.../ui/*` **절대경로**로 feature UI 만 렌더하고, feature 내부 import 는 **상대경로**. 전체 UI 정본: `features/myinfo/profile/ui/ProfileEditPage.tsx`.

---

## 4. API 연동 패턴

### 4.1 기본 패턴 (useQuery)

```typescript
// useInfiniteQuery: queryFn 은 @repo/api 직접 호출, 응답은 entities mapper 로 도메인 변환
const query = useInfiniteQuery({
  queryKey: eventsInfiniteQueryKey('progress'),
  initialPageParam: 1,
  queryFn: ({ pageParam }) => getEventList({ pageNum: pageParam, pageSize: 20, progressStatusList: ['IP'] }),
  getNextPageParam: (last, all) => ((last.list ?? []).length === 20 ? all.length + 1 : undefined),
  staleTime: 1000 * 60 * 5,
})
// events: query.data?.pages.flatMap(p => (p.list ?? []).map(mapEventListItemToEvent)) ?? []
```

> 정본: `features/event/list/useEventListPage.ts`. queryKey/mapper 는 `entities/event/{queryKeys,mapper}`.

### 4.2 useMutation 패턴

표준 shape(`useMutation` + `onSuccess` invalidate — 에러는 전역 `MutationCache.onError`, 서버 message 그대로 · FE 폴백 없음)은 [appUser/CLAUDE.md §mutation 패턴](../CLAUDE.md) 정본. 구현 예: `features/notification/useMarkNotiRead.ts`(실 API — 멱등 `retryOnNetworkError` + 의도적 무표시 `silent`).

### 4.3 Mock 데이터 패턴 (API 연동 전)

행사 **목록·상세·일정·옵션일정**과 **알림**은 모두 API 연동 완료 — 현재 `src/`에 잔존하는 `*.mock.ts`는 없다. API 연동 전 화면을 선개발할 때는 `*.mock.ts`를 feature 루트에 두고 UI에서 참조하며 `@todo`로 교체 위치를 표시합니다.

> 패턴(cross-feature 공유 쿼리): 원시 그룹은 `useEventScheduleData`가 `queryFn`에서 페치하고, `useEventSchedule`이 그 캐시를 `select`로 평탄화해 `ScheduleItem[]`만 반환한다. 정본: `entities/event/useEventSchedule.ts`(queryKey `eventsScheduleDataQueryKey`, `enabled: !!eventCode`).

### 4.4 서버 응답 형식

`ServerResponse<T>` = `{ code, message, data: T | null }` — **`code: 1` = 성공**, 그 외는 에러 코드. 타입 정본: `import type { ServerResponse } from '@repo/api/types'`.

```jsonc
{ "code": 1, "message": "OK", "data": { } }                                     // 성공
{ "code": 31002, "message": "이메일 또는 비밀번호가 일치하지 않습니다.", "data": null }  // 에러
```

### 4.5 에러 메시지 추출

```typescript
import { getApiErrorMessage, parseApiError } from '@/shared/config/api'

// 기본 (에러 메시지만 필요할 때) — 서버 message 그대로, FE 폴백 없음
const m = getApiErrorMessage(error, '')
if (m) toast.error(m)

// 에러 코드도 필요할 때 (조건 분기 필요 시)
const { code, message } = parseApiError(error, '')
if (code === 31002) {
  // 특정 에러 처리
}
if (message) toast.error(message)
```

**초대(`INVITE_*`) — 잔여 AU-7**: `useInviteEmailVerify`·`useInvitation`에서 server-docs `inviteAcceptController.html`·`BIZ_ERROR_CODES` 기준 분기 필요. webAdmin 정본: `webAdmin/src/features/auth/inviteApiError.ts` (`31804` → toast 후 로그인 라우트, stale 초대 목록 제거 등). appUser는 toast + `router.replace('/login')` 등 RN 라우팅으로 대응.

### 4.6 공통코드

> **정본**: [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md). CommonCodeProvider가 인증 후 자동 로드 — 별도 초기화 불필요.

---

## 5. 폼 처리 패턴

### 5.1 기본 패턴 (RHF + Zod + Controller)

워크플로: `validation.ts`에 Zod 스키마(`z.infer`로 타입 파생) → `useForm({ resolver: zodResolver(schema), mode: 'onBlur' })` → 각 입력은 `Controller`로 감싸 `field.value`/`onChangeText`/`onBlur` 연결, 에러는 `<FieldError errors={[errors.x]} />`.

```typescript
// 핵심 wiring — RN Input 은 onChange 가 아니라 onChangeText
<Controller
  name="email"
  control={control}
  render={({ field }) => (
    <Input value={field.value} onChangeText={field.onChange} onBlur={field.onBlur}
      error={!!errors.email} accessibilityLabel="이메일" />
  )}
/>
```

> 정본: `features/auth/validation.ts`(`loginFormSchema` 등 메시지 포함) · `features/auth/login/ui/LoginForm.tsx`(전체 폼).

### 5.2 서버 에러를 폼에 표시하는 패턴

feature 훅(`useLogin`)이 `serverError`를 prop 으로 내려주면, 폼은 클라이언트 검증 에러와 **OR 병합**해 같은 필드 아래 표시한다.

```typescript
// features/auth/login/ui/LoginForm.tsx — Zod 에러 우선, 없으면 서버 에러
const passwordError = errors.password?.message || serverError
// <Input error={!!passwordError} ... /> + {passwordError && <FieldError>{passwordError}</FieldError>}
```

### 5.3 다단계 폼 (회원가입)

**결정 규칙**: 회원가입은 **초대 이메일 기반**이며, **step 번호가 아니라 라우트 이동**으로 단계를 관리한다. 각 단계 UI 가 `useSignupStore` setter 를 호출해 누적하고, 최종 submit 에서 `useSignUp` mutation 이 전체를 전송한다.

- 누적 필드: `inviteEmail`·`inviteUserName`·`inviteUserNo`·`inviteToken`·`clientNameEnglish`·`finalUserName`·`gender`('M'|'F')·`mobileAuthKey`·`termsAgreeList` — 완료 시 `clearInviteData()`로 초기화.
- 정본: `features/auth/signupStore.ts`(상태·setter 전체) · `features/auth/signup/useSignupFlow.ts`(store + `useSignUp` 조합).

### 5.4 keyboardShouldPersistTaps

폼이 있는 `ScrollView`는 키보드가 열린 상태에서 버튼 탭이 먹히도록 **`keyboardShouldPersistTaps="handled"`** 를 항상 설정한다(미설정 시 첫 탭이 키보드 닫기로 소비됨).

---

## 6. 네비게이션 패턴

### 6.1 기본 네비게이션

```typescript
import { router } from 'expo-router'
import { toHref } from '@/shared/lib/router'

// 스택에 추가 (뒤로가기 가능)
router.push(toHref('/(app)/myinfo/profile'))

// 현재 화면 교체 (뒤로가기 불가)
router.replace(toHref('/(auth)/login'))

// 뒤로가기
router.back()

// 동적 경로 — toHref() 유틸 사용 (중첩 경로도 동일)
router.push(toHref(`/(app)/events/${id}/schedule/${scheduleId}`))

// ❌ 금지: as any 타입 캐스팅
router.push(`/(app)/events/${id}` as any)
```

### 6.2 훅에서 라우터 사용

```typescript
// 훅에서는 useRouter() + toHref, 네비게이터는 useCallback 으로 메모
const router = useRouter()
const navigateToScheduleDetail = useCallback(
  (scheduleId: string) => router.push(toHref(`/(app)/events/${id}/schedule/${scheduleId}`)),
  [id, router],
)
```

### 6.3 useLocalSearchParams — 동적 경로 파라미터

라우트 파일(`[id].tsx` 등)은 `useLocalSearchParams<{ id: string }>()`로 파라미터를 꺼내 feature 페이지에 prop 으로 전달한다. 라우팅 구조 정본: [ARCHITECTURE.md §6](./ARCHITECTURE.md#6-expo-router-라우팅-구조).

---

## 7. 에러 처리 패턴

### 7.1 핵심 원칙

에러·성공 처리는 **feature 훅(`use*.ts`)에서만** 담당합니다.
UI 컴포넌트에 `try/catch`, `toast.error()`, `getApiErrorMessage()`를 직접 작성하지 않습니다.

```typescript
// ✅ Good: feature 훅이 onSuccess 에서 haptic·toast·invalidate 담당 (에러는 전역 — meta 지정)
//          UI 는 mutateAsync/isPending 만 — <Button onPress={() => changePassword(form)} loading={isPending} />

// ❌ Bad: UI 컴포넌트에서 직접 처리
const handleSave = async (data) => {
  try {
    await passwordApi.change(data)            // ❌ UI 에서 API 직접 호출
    toast.success('변경되었습니다.')          // ❌ UI 에서 toast
  } catch (error) {
    toast.error(getApiErrorMessage(error))    // ❌ UI 에서 에러 추출
  }
}
```

> 구현 정본: `features/myinfo/.../useChangePassword.ts`(onSuccess 에서 `haptic.success()`·`authStorage.clearAll()`·`reset()` — 에러는 전역 위임, 서버 message 그대로).

### 7.2 Alert (showConfirm / showAlert)

사용자 확인이 필요한 액션은 `useAlertStore`의 `showConfirm`을 사용합니다. **`await showConfirm(...)`은 boolean 을 반환**하므로, 취소 시 early-return 으로 액션을 막는다.

```typescript
const { showConfirm } = useAlertStore()
const confirmed = await showConfirm({ title, description, confirmText: '변경', cancelText: '취소' })
if (!confirmed) return  // 취소 시 아무것도 안 함
```

### 7.3 Toast

```typescript
import { useToastStore } from '@/shared/stores/toastStore'

const toast = useToastStore()

toast.success('저장되었습니다.')
toast.error('저장에 실패했습니다.')
toast.warning('네트워크 연결을 확인해 주세요.')
```

---

## 8. SVG 아이콘 사용법

moggoji는 `react-native-svg-transformer`를 사용하여 SVG를 컴포넌트로 import합니다.
Ionicons, react-native-vector-icons 등 아이콘 라이브러리는 사용하지 않습니다.

> 공유 아이콘(`@repo/icons`, 공통코드 매핑)·앱 전용 아이콘(`@assets`) 구분과 import 규칙은 [appUser/CLAUDE.md §SVG 아이콘](../CLAUDE.md) 정본. `@repo/icons` 매핑은 [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md).

### 8.1 Import 방식

```typescript
// ✅ Good: @assets alias (tsconfig paths) — <IconBack width={24} height={24} color={colors.primary} />
import IconBack from '@assets/images/icons/icon_back.svg'

// ❌ Bad: @/assets 는 존재하지 않는 alias / 긴 상대경로
import IconBack from '@/assets/images/icons/icon_back.svg'
```

- 색상: SVG 에 `currentColor` 가 설정된 경우 `color` prop 으로 변경.
- 경로: 앱 전용 아이콘은 `assets/images/icons/icon_{name}.svg`, 공통 이미지 아이콘은 `assets/images/common/*.svg`.

### 8.3 탭 아이콘 패턴

탭 아이콘은 `tabBarButton`으로 active/inactive SVG + Label 을 직접 렌더한다(`TabBarIcon` opacity 버그 우회). 정본: `app/(app)/_layout.tsx`(`createTabBarButton`).

### 8.4 이모지 사용 규칙

일반적으로 이모지 사용은 피합니다. `ScheduleTag`는 **SVG 아이콘**(SCHEDULE_TAG_ICONS)만 사용합니다.

```typescript
// ScheduleTag: SVG 아이콘 + 텍스트 라벨
<ScheduleTag type="tour" />

// ❌ 금지: 임의 이모지 직접 사용
<Text>✅ 완료</Text>
<Text>❌ 실패</Text>
```

---

## 9. 플랫폼별 분기 처리

### 9.1 Platform.OS

`Platform.OS === 'android'` 등으로 스타일·로직을 분기한다(예: `paddingBottom: Platform.OS === 'android' ? insets.bottom : 0`).

### 9.1.1 그림자(Shadow) 토큰

React Native는 NativeWind의 `shadow-*` 클래스가 동작하지 않으므로, **`@/shared/config/theme`의 `shadows` 프리셋을 `style` prop으로 적용**합니다.

```typescript
import { shadows } from '@/shared/config/theme'

<View style={shadows.lg} />            // ✅ 토큰 (sm / default / md / lg)
<View className="shadow-lg" />         // ❌ NativeWind shadow 클래스 (RN 미동작)
// ❌ Platform.select 직접 작성 (토큰이 ios shadow*/android elevation 을 이미 분기)
```

> `shadows` 토큰은 `@repo/design-token/tokens`의 `shadow.sm/default/md/lg`를 `Platform.select`로 자동 분기합니다. iOS/Android 차이를 수동으로 다룰 필요 없습니다.

### 9.2 SafeAreaView / useSafeAreaInsets

`useSafeAreaInsets()`로 `insets.top`/`insets.bottom`을 직접 padding 에 적용한다(헤더 insets 는 `DetailHeader`·`TabHeader`에 내장). `SafeAreaView`는 **`edges` 명시 필수** — NativeWind 와 함께 쓸 때 `edges={['top']}`처럼 방향을 지정해야 의도대로 동작한다.

### 9.3 Web vs Dev Client (Storage fallback)

Dev Client(네이티브 빌드)는 SecureStore, Web 환경은 AsyncStorage 로 fallback 한다(`Platform.OS === 'web'` 분기). 정본: `core/storage.ts`(`authStorage`).

---

## 9-A. 바텀 시트 패턴 (AppBottomSheet)

`Popup variant="half"` 대신 `AppBottomSheet`를 사용합니다. `@gorhom/bottom-sheet`의 `BottomSheetModal` 기반으로 네이티브 제스처 드래그를 지원합니다.

Props·주의사항은 -> [COMPONENT-GUIDE.md AppBottomSheet](./COMPONENT-GUIDE.md#appbottomsheet), 소스 정본 `shared/components/app-bottom-sheet.tsx`.

**snapPoints 기준 (feature별)**

| 사용처 | snapPoints |
|--------|-----------|
| 행사 필터 | `['60%']` |
| 운영자/행사 공지 | `['50%']` |
| 나중에 선택 안내 | `['45%']` |
| 약관동의 | `['75%']` |

> **`Popup variant="half"` 사용 금지** — 신규 코드에서는 항상 `AppBottomSheet` 사용.

---

## 9-B. 리스트 패턴 (AppList)

`FlatList` 대신 `AppList`를 사용합니다. `@shopify/flash-list v2` 래퍼로 내장 로딩/빈 상태를 제공합니다.

Props는 -> [COMPONENT-GUIDE.md AppList](./COMPONENT-GUIDE.md#applist), 소스 정본 `shared/components/app-list.tsx`.

> **`FlatList` 직접 사용 금지** (예외: `OnboardingPage` 의 수평 페이징). 모든 일반 리스트는 `AppList` 사용.

---

## 9-C. Haptic 피드백 패턴

메서드 목록·feature 훅 조합 패턴(good/bad)은 -> [COMPONENT-GUIDE.md haptic](./COMPONENT-GUIDE.md#haptic-sharedlib) · [CONVENTION.md §10-A](./CONVENTION.md#10-a-haptic-피드백-규칙) 정본.

---

## 9-D. Heartbeat 패턴 (useHeartbeat)

### 9-D.1 목적

앱이 백그라운드에서 포그라운드로 복귀할 때 서버에 세션 유효성을 알리는 패턴입니다. `@repo/api/auth`의 `heartbeat()`를 호출하여 토큰 만료/디바이스 충돌을 조기에 감지합니다.

### 9-D.2 기본 사용법

`useHeartbeat`은 인증된 화면 루트(`(app)/_layout.tsx`)에 **한 번만 마운트**한다(`useHeartbeat()` 호출 1줄, `isAuthenticated` 체크는 훅 내부). 내부에서 `AppState.addEventListener('change')`로 백그라운드 → 포그라운드 전환을 감지한다.

### 9-D.3 동작 규칙

| 조건 | 동작 |
|------|------|
| 포그라운드 진입 (`active` 전환) | `heartbeat()` 1회 호출 |
| 포그라운드 ↔ 인액티브 미세 전환 | 무시 (`appStateRef`로 직전 상태 비교) |
| 인증 안 됨 (`isAuthenticated === false`) | 리스너 등록 안 함 |
| `heartbeat()` 실패 | silent — 토큰 만료는 인터셉터가 처리 |

### 9-D.4 실제 구현

정본: `features/auth/useHeartbeat.ts`. `appStateRef`(useRef)로 직전 상태를 비교해 `!== 'active' && next === 'active'`일 때만 `void heartbeat().catch(() => {})` (실패 silent). cleanup 은 `sub.remove()`.

### 9-D.5 폴링과의 차이

`useHeartbeat`은 **폴링(주기적 호출)이 아닙니다**. AppState 전환 이벤트 기반이므로 백그라운드에서 호출되지 않으며, 배터리/네트워크 부담이 거의 없습니다. webAdmin은 SSE 기반 알림과 함께 별도 polling을 사용하지만 RN에서는 이 패턴을 채택했습니다.

---

## 10. 코드 컨벤션

코드 컨벤션의 전체 규칙은 -> [CONVENTION.md](./CONVENTION.md) 참조.

아래는 개발 시 특히 자주 참고하는 항목의 요약입니다.

### 10.1 네이밍 규칙

-> [CONVENTION.md §3](./CONVENTION.md#3-파일-및-디렉터리-네이밍) 참조.

### 10.2 Import 순서

ESLint(`simple-import-sort`)가 단일 출처. PostToolUse hook이 `eslint --fix`를 자동 실행하므로 수동 정렬 금지. -> [CONVENTION.md §4](./CONVENTION.md#4-import-순서) 참조.

### 10.3 컴포넌트 작성 순서

```typescript
// 1. imports → 2. 타입 정의 → 3. 내부 상수 → 4. 컴포넌트 정의 → 5. displayName
```

-> [CONVENTION.md §2.3](./CONVENTION.md#23-컴포넌트-파일-구조) 참조.

### 10.4 금지 패턴 요약

-> [CONVENTION.md §10](./CONVENTION.md#10-금지-패턴) 참조.

---

## 11. 자주 묻는 질문

### Q1. 새로운 화면을 추가하려면?

`app/` 라우트 파일 → `features/{domain}/ui/` 페이지 컴포넌트 → 필요 시 `use{Domain}Page.ts`(페이지 훅)·`use*.ts`(API 훅), 모두 feature 루트 flat. 상세 패턴: [§3](#3-feature-개발-패턴).

### Q2. 공통 상태를 여러 화면에서 공유하려면?

- 여러 feature 공유: `shared/stores/`에 Zustand 스토어
- 한 feature 내부 공유: `features/{domain}/{name}Store.ts` (camelCase, 예: `signupStore.ts`) — feature 루트 flat

### Q3. API 연동 전에 화면을 개발하려면?

mock 데이터를 feature 루트(`*.mock.ts`)에 두고 `@todo` 주석으로 연동 위치를 표시한다. (행사 **목록·상세·일정·옵션일정·알림**은 이미 연동됨.) 상세: [§4.3](#43-mock-데이터-패턴-api-연동-전).

### Q4. 에러 메시지를 서버에서 받으면?

`getApiErrorMessage(error, '')` — 서버 `message` 그대로(FE 폴백 없음, 없으면 빈 문자열 → `if(message)` 로 가드). 네트워크/404·5xx 등 서버가 줄 수 없는 케이스 문구는 HTTP 클라이언트가 채운다. (UI 직접 호출 X — 전역 `MutationCache.onError` 가 사용, 특수 분기 훅의 `onError` 만 직접 호출, [§7](#7-에러-처리-패턴).)

### Q5. 리스트가 많을 때 성능 최적화는?

50개 이상은 `AppList`(`@shopify/flash-list v2` 래퍼)로 통일하고 `ScrollView + map`·`FlatList` 직접 사용을 지양한다. Props: [COMPONENT-GUIDE.md AppList](./COMPONENT-GUIDE.md#applist), 규칙: [§9-B](#9-b-리스트-패턴-applist).

---

## 12. 폼 검증 (Zod + RHF)

> **정본**: [FORM_VALIDATION_GUIDE.md](./FORM_VALIDATION_GUIDE.md) — 스키마·useForm mode·Controller·SMS·서버 에러 setServerError·체크리스트 전부.

에러 처리 위치: [CONVENTION.md §11.4](./CONVENTION.md#114-에러-처리-위치).

---

## 13. 공통코드 (@repo/common-code)

> **정본**: [COMMON-CODE-GUIDE.md](./COMMON-CODE-GUIDE.md) · [packages/common-code/README.md](../../packages/common-code/README.md).

useCodeList · map fallback · Badge variant · 금지 패턴(hardcode·래퍼 훅) — 모두 COMMON-CODE-GUIDE에 SSOT.

---

## 참고

- [ARCHITECTURE.md](./ARCHITECTURE.md) — FSD 구조, 레이어 규칙
- [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) — shared/ui 컴포넌트 사용법
- [CONVENTION.md](./CONVENTION.md) — 코드 컨벤션
- [SETUP-GUIDE.md](./SETUP-GUIDE.md) — 개발 환경 구축 (Expo, EAS)
- [packages/design-token/README.md](../../packages/design-token/README.md) — @repo/design-token 토큰·프리셋
