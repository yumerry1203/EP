# moggoji 코드 컨벤션

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> 이 문서는 moggoji 프로젝트의 모든 코드에 적용되는 규칙입니다. PR 리뷰 기준으로 사용합니다.

---

## 목차

1. [함수 선언 방식](#1-함수-선언-방식)
2. [컴포넌트 작성 규칙](#2-컴포넌트-작성-규칙)
3. [파일 및 디렉터리 네이밍](#3-파일-및-디렉터리-네이밍)
4. [import 순서](#4-import-순서)
5. [export 방식](#5-export-방식)
6. [타입 작성 규칙](#6-타입-작성-규칙)
7. [상태 관리 규칙](#7-상태-관리-규칙)
8. [스타일링 규칙 (NativeWind)](#8-스타일링-규칙-nativewind)
9. [라우팅 규칙](#9-라우팅-규칙)
10. [금지 패턴](#10-금지-패턴)
11. [권장 패턴](#11-권장-패턴)
12. [주석 작성 기준](#12-주석-작성-기준)
13. [Git 컨벤션](#13-git-컨벤션)
14. [PR 체크리스트](#14-pr-체크리스트)

---

## 1. 함수 선언 방식

### 규칙: 화살표 함수 전용

모든 함수와 컴포넌트는 화살표 함수로 작성합니다. `function` 키워드는 금지입니다.

```tsx
// ✅ Good
export const formatDate = (date: string) => date.replace(/-/g, '.')

// ❌ Bad — function 키워드 금지
export default function LoginScreen() { return <View /> }
function formatDate(date: string) { return date.replace(/-/g, '.') }
```

### 이유

- 프로젝트 전체 코드 스타일 통일
- 호이스팅 오해 방지
- 화살표 함수의 `this` 바인딩 특성 활용

---

## 2. 컴포넌트 작성 규칙

### 2.1 displayName 필수

모든 컴포넌트에 `displayName`을 명시합니다 (React DevTools·에러 스택 추적).

```tsx
export const EventCard = ({ title }: { title: string }) => <View><Text>{title}</Text></View>
EventCard.displayName = 'EventCard'   // ✅ 필수 — 누락 시 Bad
```

### 2.2 forwardRef 사용 (shared/ui 인터랙티브 컴포넌트)

`shared/ui`의 인터랙티브·DOM 노출 컴포넌트(`Input`, `Button` 등 react-hook-form Controller ref 연동이 필요한 경우)는 `forwardRef`를 사용합니다.
순수 display 컴포넌트(`Badge`, `Card`, `SkeletonRect` 등)는 forwardRef 없이도 무방합니다.

```tsx
// ✅ Good — ref 연동 필요 컴포넌트
export const Card = forwardRef<View, ViewProps>(({ className, ...props }, ref) =>
  <View ref={ref} className={cn('rounded-lg bg-white', className)} {...props} />)
Card.displayName = 'Card'

// ❌ Bad — shared/ui 인터랙티브에서 forwardRef 누락 (ref 전달 불가)
export const Card = ({ className, ...props }: ViewProps) => <View ... />
```

### 2.3 컴포넌트 파일 구조

컴포넌트 파일 내 선언 순서를 통일합니다 (정본 예시: `shared/ui/button.tsx`):

```tsx
// 1. imports
// 2. 타입 정의 (type · interface)
// 3. 내부 상수 (컴포넌트 밖 — variantClass 등)
// 4. 컴포넌트 정의 (export const ...)
// 5. displayName
```

### 2.4 API 훅 / 페이지 훅 / UI 분리

features 내 파일은 flat 구조로 배치됩니다 (`model/`, `hook/` 서브디렉토리 없음). features 폴더의 전체 구조 및 코드 예시는 -> [ARCHITECTURE.md §5.2](./ARCHITECTURE.md#52-features--비즈니스-기능) 참조.

| 레이어 | 위치 | 역할 |
|--------|------|------|
| API 훅 (조회) | `features/*/use{Domain}*.ts` (루트 flat) | `useQuery` 기반 API 조회, 서버 에러, 스토어 조작 |
| API 훅 (변경) | `features/*/{sub}/use{Action}.ts` (sub-feature) | `useMutation` 기반 변경 액션 (`mutateAsync/mutate`, `isPending`) |
| 페이지 훅 | `features/*/use{Domain}Page.ts` | 여러 훅 조합, 페이지 로컬 상태 |
| ui | `features/*/ui/*.tsx` | 훅 결과 받아 렌더링만 담당 |

mutation 훅은 `useMutation`을 사용하고, 소비처(UI)에서는 `mutateAsync`/`mutate` 와 `isPending` 만 사용합니다.

```tsx
// ✅ Good — sub-feature 경로 · feature 루트 flat · entities 직접 경로
import { useLogin } from '@/features/auth/login/useLogin'
import type { LoginFormData } from '@/features/auth/types'
import { useGetEventDetail } from '@/entities/event/useGetEventDetail'

// ❌ Bad — model/ 서브디렉토리 (사용 금지)
import { useLogin } from '@/features/auth/model/useLogin'

// ✅ Good — UI는 feature 훅에서 결과만 받음
const { handleLogin, isSubmitting, serverError } = useLogin()
// ❌ Bad — UI에서 API 직접 호출
const res = await apiClient.post('/login', data)
```

---

## 3. 파일 및 디렉터리 네이밍

### 3.1 파일 이름

| 종류 | 규칙 | 예시 |
|------|------|------|
| 컴포넌트 파일 | PascalCase | `EventCard.tsx`, `LoginForm.tsx` |
| 훅 파일 | camelCase | `useLogin.ts`, `useEventDetailPage.ts` |
| 타입 파일 | `types.ts` (feature 루트) | `features/auth/types.ts`, `features/event/types.ts` |
| Mock 파일 | kebab-case + `.mock.ts` | `event.mock.ts` (API 선개발 시에만. 현재 `src/`에 잔존 없음 — 전 화면 API 연동 완료) |
| 상수 파일 | kebab-case + `.constants.ts` | `signup.constants.ts` |
| 스토어 파일 | camelCase + `Store.ts` | `alertStore.ts`, `signupStore.ts` |
| 유틸 파일 | camelCase | `utils.ts`, `noti.utils.ts` |
| 라우트 파일 (Expo) | kebab-case | `find-id.tsx`, `sign-up.tsx` |

### 3.2 디렉터리 이름

모든 디렉터리는 `kebab-case`:

```
src/features/myinfo/       # Good
src/features/myInfo/       # Bad — camelCase 금지
```

예외: Expo Router의 라우트 그룹 `(auth)`, `(app)` — 괄호 포함 소문자

### 3.3 변수 / 함수 이름

| 종류 | 규칙 | 예시 |
|------|------|------|
| 변수 | camelCase | `eventList`, `isLoading` |
| 상수 | SCREAMING_SNAKE_CASE | `MOCK_EVENTS`, `SCHEDULE_TAG_TEXT` |
| 타입/인터페이스 | PascalCase | `EventCard`, `LoginFormData` |
| 훅 | `use` 접두사 camelCase | `useLogin`, `useEventDetailPage` |
| 이벤트 핸들러 | `handle` 접두사 camelCase | `handleLogin`, `handleChangeStatus` |
| 네비게이션 함수 | `navigateTo` 접두사 camelCase | `navigateToScheduleDetail` |

---

## 4. import 순서

**ESLint(`simple-import-sort`)가 단일 출처(source of truth)**. PostToolUse hook 이 Edit/Write 직후 `eslint --fix` 를 실행해 자동 정렬하므로 수동 정렬 금지. 아래는 lint 가 강제하는 결과를 참고용으로 정리한 것이다.

ESLint 는 import 를 **두 그룹**으로 나눈다 (각 그룹 내부는 알파벳순, 그룹 사이 빈 줄 1개).

### 그룹 1 — 외부 모듈 + alias (`@assets`, `@repo/*`) 통합 알파벳순

`@` 로 시작하는 패키지/alias, 스코프 없는 서드파티, React/RN 코어가 하나의 블록에 알파벳순으로 정렬된다.

```tsx
import IconAlarmOff from '@assets/images/icons/icon_alarm_off.svg'
import { typography } from '@repo/design-token/tokens'
import { useQuery } from '@tanstack/react-query'
import { Redirect, Tabs } from 'expo-router'
import React from 'react'
import { ActivityIndicator, View } from 'react-native'
```

### 그룹 2 — 내부 모듈 (`@/*`) 알파벳순

```tsx
import { useHeartbeat } from '@/features/auth/useHeartbeat'
import { ErrorBoundary } from '@/shared/components/error-boundary'
import { useIsAuthenticated } from '@/shared/stores/authStore'
```

### 주의 사항

- `@assets/*` 는 SVG/이미지 alias 로 `@/assets` 가 아니라 **`@assets`** (tsconfig paths) — §10.3 참조.
- 수동 6-그룹 분리 규약은 사용하지 않는다. ESLint 알파벳순 정렬이 공식 기준이다.
- 수동으로 재정렬하면 lint hook 이 즉시 되돌림.

### shared/ 하위 import 경로 규칙

`shared/` 하위 디렉터리는 모두 **배럴(`index.ts`) 없음** — **소스 파일 경로로 직접 import** 한다. webAdmin 과 동일 정책 (fe/CLAUDE.md §shared).

```ts
// ✅ Good — 직접 파일 경로
import { cn } from '@/shared/lib/utils'
import { Button } from '@/shared/ui/button'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'

// ❌ Bad — 배럴 경로 (배럴 파일 자체가 존재하지 않음)
import { cn } from '@/shared/lib'
import { Button } from '@/shared/ui'
```

> 이유: IDE auto-import 와 일치 · Metro/Vite tree-shaking 명확 · 순환 의존 회피 · 모노레포 일관성.

---

## 5. export 방식

### 5.1 features/: named export, barrel export 금지

`features/` 하위 파일은 named export만 사용하고, `index.ts` barrel export를 지양합니다.

```ts
// ✅ Good — 직접 파일 경로
import { useLogin } from '@/features/auth/login/useLogin'

// ❌ Bad — features/auth/index.ts 에서 barrel re-export 금지 (tree-shaking 방해·순환 의존)
export { useLogin } from './login/useLogin'
```

`entities/` 레이어의 index.ts barrel 도 두지 않습니다 (직접 경로). `shared/` 정책은 §4 참조 (배럴 없음).

### 5.2 shared/ui/ · shared/components/: 직접 파일 경로 + named export

```ts
import { Button } from '@/shared/ui/button'                       // 순수 UI 프리미티브 — shared/ui
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet' // 로직 포함 — shared/components

// 분류 기준: 로직(store 소비, 네이티브 래핑, 상태머신 등)이 있으면 components/. 배럴 없음 → 직접 경로만.
```

### 5.3 default export 금지

Expo Router의 라우트 파일(`app/` 디렉터리)은 예외입니다.

```ts
export const LoginScreen = () => { ... }   // ✅ Good — named export
export default LoginScreen                 // ❌ Bad — 단, app/ 라우트 파일은 default export 필수 (예외)
```

---

## 6. 타입 작성 규칙

### 6.1 interface vs type

| 상황 | 사용 |
|------|------|
| 컴포넌트 Props | `interface` |
| 객체 형태 타입 | `interface` |
| Union / Intersection | `type` |
| 함수 타입 | `type` |
| 유틸리티 타입 조합 | `type` |

```ts
interface EventCardProps { title: string; status: EventStatus; onPress: () => void }  // 객체 → interface
type EventStatus = '준비중' | '진행중' | '종료' | '취소'                                // union → type
```

### 6.2 any 금지

`any` 타입은 절대 사용하지 않습니다. `unknown`으로 받은 뒤 타입 가드를 사용합니다.

```ts
// ✅ Good — unknown + 타입 가드
const handleError = (error: unknown) => { if (error instanceof Error) setServerError(error.message) }
// ❌ Bad — any 금지
const handleError = (error: any) => setServerError(error.message)
```

### 6.3 타입 단언

`as any` 절대 금지. 동적 경로는 `toHref()` 유틸 사용 — 예시 정본은 [§9.2 동적 경로](#92-동적-경로) (§10.4와 동일 규칙, 중복 기재하지 않음).

### 6.4 타입 파일 위치

**도메인 핵심 타입**은 `entities/`에 위치합니다. **feature-local 타입**은 feature 루트에 flat하게 위치합니다.

```
# 도메인 핵심 타입 (entities)
entities/event/types.ts       # Event, AttendanceStatus, EventStatus 등
entities/notification/types.ts        # NotiType, NotiItem
# feature-local 타입 (flat, domain prefix 없음)
features/event/types.ts      # entities re-export + feature 전용 타입
features/auth/types.ts        # LoginFormData, SignupFormData 등

# 공용 타입
shared/ 또는 @repo/api/types
```

> **주의**: `features/*/model/*.types.ts`, `features/*/{domain}.types.ts` 경로는 사용하지 않습니다. feature 루트에 `types.ts` 단일 파일로 작성합니다.

---

## 7. 상태 관리 규칙

### 7.1 상태 분류

| 상태 종류 | 도구 | 위치 |
|----------|------|------|
| 서버 상태 (API 데이터) | TanStack Query | `features/*/use*.ts` (루트 flat) |
| 전역 클라이언트 상태 | Zustand | `shared/stores/` |
| 피처 전용 클라이언트 상태 | Zustand | `features/*/*Store.ts` (루트 flat) |
| UI 로컬 상태 | useState | 컴포넌트 or 페이지 훅 |
| 폼 상태 | React Hook Form | `features/*/ui/*.tsx` |

### 7.2~7.4 queryKey 규칙 · Zustand 구독/접근

> queryKey 네이밍(고정키/팩토리)·Zustand 선택적 구독·컴포넌트 vs 비컴포넌트 `getState()` 접근 규칙은 [`.claude/knowledge/appuser.md` §상태 관리 상세](../../.claude/knowledge/appuser.md) 참조 (reviewer 집행).

### 7.5 staleTime — 전역 0 (항상 fresh), 캐시는 훅별 opt-in

```ts
// 기본 — staleTime 미지정 (전역 0 + refetchOnMount 'always', 항상 fresh)

// 캐시가 필요한 훅만 명시 + 사유 주석 (예: 상세 화면 재진입 재조회 억제)
staleTime: 1000 * 60 * 5
```

> web·app 통일 정책 정본: `.claude/knowledge/conventions.md` §staleTime

---

## 8. 스타일링 규칙 (NativeWind)

> 이 절은 **규칙(do/don't)**. 토큰 **값·전체 표**(variant·색상 hex·radius·shadow)는 [COMPONENT-GUIDE.md §5](./COMPONENT-GUIDE.md#5-디자인-토큰-가이드)가 정본.

### 8.1 spacing: 표준 Tailwind 스케일 사용

moggoji는 **표준 Tailwind 스케일**을 사용합니다. `mt-N = N×4px`입니다.

| className | 픽셀 | 용도 |
|-----------|------|------|
| `p-1` | 4px | |
| `p-2` | 8px | |
| `p-4` | 16px | |
| `px-6`, `py-6` | 24px | 화면 가로 패딩 |
| `mt-8` | 32px | |
| `gap-4` | 16px | 아이템 간격 |
| `gap-6` | 24px | |
| `h-14` | 56px | 기본 버튼 높이 |

```tsx
<View className="pt-6 px-6 pb-4 mt-8 gap-4" />  // ✅ Good — 표준 스케일 (24,24,16,32,16 px)
<View className="pt-[24px] px-[24px]" />        // ❌ Bad — arbitrary value 남발
<View className="pt-24 px-24" />                // ❌ Bad — 비표준 spacing (pt-24 = 6rem)
```

### 8.2 typography: Text variant (StyleSheet + design-token)

NativeWind `theme.extend.fontSize`가 RN Web에서 미적용되므로, **variant**로 StyleSheet 기반 타이포그래피 적용.

```tsx
// ✅ Good — variant로 fontSize·lineHeight·fontFamily 동시 적용 (색상만 className)
<Text variant="m-8" className="text-gray-2">본문</Text>
// ❌ Bad — px 직접 지정 (Pretendard fontFamily 미적용)
<Text style={{ fontSize: 16 }}>본문</Text>
```

### 8.3 variant 값

`m-1~12`(26~12px)·`title-1~8`(32~16px)·`body-1~8`(16~12px). **전체 표(fontSize·lineHeight·fontWeight) → [COMPONENT-GUIDE.md §5.2](./COMPONENT-GUIDE.md#52-typography--text-variant)**.

### 8.4 색상: 디자인 토큰 사용

하드코딩 색상 금지. `tailwind.config.js`의 `@repo/design-token/tailwind/preset.native.cjs`에 정의된 토큰을 사용합니다.

```tsx
<View className="bg-primary border border-border" />   // ✅ Good — 토큰
<View style={{ backgroundColor: '#11C5A7' }} />         // ❌ Bad — 하드코딩 색상
```

### 8.5 cn() 함수 사용

조건부 클래스 조합 시 `cn()` 유틸리티를 사용합니다:

```tsx
import { cn } from '@/shared/lib/utils'
<View className={cn('px-6 flex-1', isActive && 'bg-primary/10', className)} />              // ✅ Good
<View className={`px-6 flex-1 ${isActive ? 'bg-primary/10' : ''} ${className}`} />          // ❌ Bad
```

### 8.6 height: flex-1 vs h-full

```tsx
<View className="flex-1" />   // ✅ Good — RN 화면 전체 높이
<View className="h-full" />    // ❌ Bad — 부모 높이 기준이라 예측 어려움
```

### 8.7 arbitrary height 금지 — style prop 사용

동적 또는 고정 px 값이 필요한 경우 `h-[Npx]` arbitrary className 대신 `style={{ height: N }}`을 사용한다.

```tsx
// ✅ Good — style prop (고정·동적 둘 다)
<View style={{ height: 291 }} className="absolute top-0 bg-primary/[0.03]" />
<View style={{ height: status === 'UPCOMING' ? 291 : 432 }} />
// ❌ Bad — arbitrary height className
<View className="h-[291px]" />
```

### 8.8 NativeWind dynamic class 금지

NativeWind(Tailwind JIT)는 **코드에 문자열 그대로 존재하는 class만** CSS 생성한다. 동적 문자열은 스캔되지 않아 스타일이 적용되지 않는다.

```tsx
// ❌ Bad — dynamic string, JIT 미스캔 → 스타일 미적용
<View className={`mt-${size}`} />

// ✅ Good — map (값→완전한 class)
const spacingMap = { sm: "mt-2", md: "mt-4", lg: "mt-6" }
<View className={spacingMap[size]} />
// ✅ Good — cn(clsx)
<View className={cn("mt-4", isActive && "bg-primary")} />
```

**규칙**: `className`에 `mt-${value}`, `px-${value}` 등 dynamic string 사용 금지.

---

## 9. 라우팅 규칙

### 9.1 router 사용 패턴

```ts
import { router } from 'expo-router'
import type { Href } from 'expo-router'

// 푸시 (스택에 추가)
router.push(toHref('/(app)/events'))

// 리플레이스 (현재 화면 대체 — 뒤로가기 불가)
router.replace(toHref('/(app)/today'))

// 뒤로가기
router.back()
```

### 9.2 동적 경로

```ts
// Good
router.push(toHref(`/(app)/events/${id}`))
router.push(toHref(`/(app)/events/${eventId}/schedule/${scheduleId}`))

// Bad — as any 사용
router.push(`/(app)/events/${id}` as any)
```

### 9.3 라우트 파일 이름

Expo Router 라우트 파일은 `kebab-case`를 사용합니다:

```
app/(auth)/find-id.tsx       # Good
app/(auth)/FindId.tsx        # Bad
app/(app)/events/[id].tsx    # Good (동적 세그먼트)
```

---

## 10. 금지 패턴

### 10.1 spacing override 금지

```js
// tailwind.config.js — ❌ Bad: theme.extend.spacing 오버라이드 금지
// (@repo/design-token·NativeWind 표준 스케일 파괴 → Input/Button 레이아웃 깨짐)
theme: { extend: { spacing: { '24': '2.4rem' } } }
```

### 10.2 rem 기반 fontSize 금지

NativeWind는 rem을 지원하지 않습니다.

```js
// tailwind.config.js
fontSize: { 'm-4': '1.6rem' }                  // ❌ Bad — NativeWind에서 rem 무시됨
fontSize: { 'm-4': [16, { lineHeight: 28 }] }  // ✅ Good — px 숫자로 명시
```

### 10.3 Ionicons / 이모지 금지

```tsx
// Bad — Ionicons 사용
import { Ionicons } from '@expo/vector-icons'
<Ionicons name="arrow-back" size={24} />

// Bad — 이모지 아이콘
<Text>📨</Text>

// ✅ Good — 공유 아이콘 (@repo/icons) — 공통코드 매핑·범용 아이콘
import { TransportTypeBus } from '@repo/icons'
import { getCodeIcon } from '@repo/icons/map'
<TransportTypeBus width={24} height={24} />

// ✅ Good — 앱 전용 아이콘 (@assets alias, NOT @/assets)
import IconBack from '@assets/images/icons/icon_back.svg'
<IconBack width={24} height={24} />

// ❌ Bad — 존재하지 않는 alias
import IconBack from '@/assets/images/icons/icon_back.svg'
```

### 10.4 router.push as any 금지

동적 경로는 `toHref()`(`@/shared/lib/router`) — 예시 정본은 [§9.2 동적 경로](#92-동적-경로).

### 10.5 FlatList → AppList 사용

리스트 렌더링은 `FlatList` 대신 `AppList`(`@shopify/flash-list v2` 래퍼)를 사용합니다.
`AppList`는 스켈레톤 로딩(`isLoading`) 및 빈 상태(`emptyComponent`)를 내장합니다.

```tsx
// ✅ Good: AppList 사용
import { AppList } from '@/shared/components/app-list'

<AppList
  data={events}
  renderItem={({ item }) => <EventListItem event={item} />}
  keyExtractor={(item) => item.id}
  isLoading={isLoading}
  emptyComponent={<EmptyState />}
  skeletonItemHeight={80}
/>

// ❌ Bad: 인덱스 key 사용 (AppList 포함 모든 리스트에서 금지)
<AppList keyExtractor={(_, i) => String(i)} ... />

// ❌ Bad: FlatList 직접 사용 (문서화된 예외 외 금지)
import { FlatList } from 'react-native'
<FlatList data={events} renderItem={...} />

// ❌ Bad: ScrollView + map (50개 이상 성능 저하)
<ScrollView>
  {events.map(event => <EventCard key={event.id} event={event} />)}
</ScrollView>
```

**FlashList v2 주의 사항**:
- `skeletonItemHeight`는 로딩 스켈레톤 아이템 높이(dp) 힌트 — FlashList v2에서는 리스트 성능에 영향 없음
- `isLoading=true`이면 SkeletonRect 6개를 표시 (데이터 없이도 스켈레톤 확인 가능)

### 10.6 UI에서 직접 API 호출 금지

```tsx
// ❌ Bad — UI에서 직접 API 호출 (useEffect + apiClient)
const EventList = () => { useEffect(() => { apiClient.get('/events')... }, []) }
// ✅ Good — feature 훅으로 분리
const EventList = () => { const { inProgressEvents } = useEventListPage('inProgress') }
```

### 10.7 `<br/>` 금지 — React Native Text 내 줄바꿈

React Native는 HTML 요소를 렌더링하지 않는다. `<br/>` 은 RN에서 무시되어 줄바꿈 없이 텍스트가 붙는다.

```tsx
// ❌ Bad — RN에서 <br/> 는 렌더링되지 않음 (줄바꿈 미적용)
<Text variant="m-8">
  첫 번째 줄.<br/> 두 번째 줄.
</Text>

// ✅ Good — 문자열 이스케이프 사용
<Text variant="m-8">
  {'첫 번째 줄.\n두 번째 줄.'}
</Text>
```

### 10.8 console.log 금지 (프로덕션 코드)

```ts
console.log('event data:', data)                 // ❌ Bad
if (__DEV__) console.log('event data:', data)    // ✅ Good — 제거 또는 __DEV__ 가드
```

---

## 10-A. Haptic 피드백 규칙

> 메서드 표(`press/success/warning/error` 사용 기준) 정본: [COMPONENT-GUIDE.md §haptic](./COMPONENT-GUIDE.md#haptic-sharedlib). 호출 코드는 `shared/lib/haptic.ts`.

- `Haptics.impactAsync()` 등 **직접 호출 금지** — 반드시 `haptic` 유틸(`@/shared/lib/haptic`) 경유
- 버튼 클릭 시 `haptic.press()` 권장(필수 아님). 동일 이벤트에 여러 haptic 중복 호출 금지

---

## 11. 권장 패턴

### 11.1 useCallback / useMemo 적용 기준

성능 최적화가 명확히 필요한 경우에만 적용합니다. 과도한 memoization은 오히려 성능 저하를 일으킵니다.

```tsx
// ✅ useCallback — 자식에 전달하는 핸들러 / useMemo — 비용 큰 계산·참조 동일성
const handlePress = useCallback(() => navigateToDetail(item.id), [item.id])
const filteredEvents = useMemo(() => events.filter((e) => e.status === activeTab), [events, activeTab])
// ❌ Bad — 단순 핸들러는 memoization 불필요
const handleToggle = useCallback(() => setOpen(!open), [open])
```

### 11.2 조건부 렌더링

```tsx
{isLoading && <SkeletonList />}                                 // ✅ && / 삼항
const showEmptyState = !isLoading && events.length === 0        // ✅ 복잡 조건은 변수로
{events.length && <EventList />}                                // ❌ Bad — 0 이 렌더링됨
```

### 11.3 useRef: DOM 접근 vs 값 보존

```tsx
// ref로 값 보존 (리렌더 불필요한 경우)
const prevValueRef = useRef<string>('')
prevValueRef.current = value  // 리렌더 없이 값 저장

// ref로 RN 컴포넌트 접근
const inputRef = useRef<TextInput>(null)
inputRef.current?.focus()
```

### 11.4 에러 처리 위치

```ts
// ✅ Good — feature 훅에서 try/catch + setServerError (UI는 serverError만 소비)
export const useLogin = () => {
  const [serverError, setServerError] = useState<string>()
  const handleLogin = useCallback(async (data: LoginFormData) => {
    try { await loginApi(data) }
    catch (error) { setServerError(getApiErrorMessage(error, '')) } // 서버 message 그대로 · FE 폴백 없음
  }, [])
  return { handleLogin, serverError }
}
// ❌ Bad — UI에서 try/catch + Alert.alert
```

### 11.5 Mock 데이터 관리

```ts
// ✅ Good — 별도 .mock.ts 파일 분리 (feature/entities 루트) + queryFn 에 TODO 주석
export const MOCK_ITEMS: ExampleItem[] = [{ id: '1', title: '예시 데이터' }]   // example.mock.ts
queryFn: async () => { /* TODO: 실제 API 연동으로 교체 */ return MOCK_ITEMS }
```

---

## 12. 주석 작성 기준

### 12.1 JSDoc 주석: 훅 및 유틸리티 함수

공용 훅, 유틸리티 함수에는 JSDoc 주석을 작성합니다:

```ts
/**
 * 행사 상세 페이지 로직
 *
 * @param id 행사 ID
 * @returns event, status, handleChangeStatus, navigateToScheduleDetail
 *
 * @example
 * const { event, status, handleChangeStatus } = useEventDetailPage('event-1')
 */
export const useEventDetailPage = (id: string) => { ... }
```

### 12.2 인라인 주석: 복잡한 로직

```ts
// Good — 왜 이렇게 했는지 설명
// accepted → declined: 확인 팝업 후 변경
// declined / pending → accepted: 바로 변경
if (status === 'accepted') {
  const confirmed = await showConfirm({ ... })
  if (!confirmed) return
}

// Bad — 코드를 그대로 설명 (의미 없음)
// status가 accepted이면 confirmed를 기다린다
if (status === 'accepted') {
  const confirmed = await showConfirm({ ... })
}
```

### 12.3 TODO 주석: API 연동 예정

```ts
// Good — 구체적인 엔드포인트와 처리 방향 명시
/**
 * @todo API 개발 완료 시 실제 API 연동 필요
 * - 실제 엔드포인트: POST /app/v1/login
 * - Mock 데이터 제거 후 주석 처리된 apiClient 코드 활성화
 */

// Bad — 막연한 TODO
// TODO: 나중에 고치기
```

---

## 13. Git 컨벤션

### 13.1 브랜치 이름

```
{타입}/{이슈번호 또는 설명}

feat/event-detail-page
fix/login-form-validation
refactor/event-list-flatlist
docs/setup-guide-update
chore/update-dependencies
```

### 13.2 커밋 메시지

```
{타입}: {변경 내용 요약}

타입:
  feat      새 기능
  fix       버그 수정
  refactor  리팩터링 (기능 변경 없음)
  style     스타일/포맷 변경
  docs      문서 수정
  chore     빌드/설정 변경
  test      테스트 추가/수정
```

예시:

```
feat: 행사 상세 페이지 참가 상태 변경 기능 구현
fix: 로그인 폼 비밀번호 필드 눈 토글 버그 수정
refactor: EventList에 AppList 적용
docs: SETUP-GUIDE 환경 변수 섹션 업데이트
chore: react-native-svg 15.15.4로 업데이트
```

### 13.3 커밋 단위

- 하나의 커밋 = 하나의 논리적 변경
- 타입 + 파일 변경 + 테스트를 함께 커밋
- "작업 중", "임시 저장" 등의 커밋 금지

---

## 14. PR 체크리스트

PR 제출 전 아래 항목을 자가 점검합니다:

### 코드 품질

- [ ] `pnpm type-check` 통과
- [ ] `pnpm lint` 경고 없음
- [ ] `any` 타입 사용 없음
- [ ] `as any` 단언 없음

### 컴포넌트

- [ ] 모든 컴포넌트에 `displayName` 작성
- [ ] `shared/ui` 인터랙티브 컴포넌트에 `forwardRef` 적용 (display-only는 선택)
- [ ] `function` 키워드 대신 화살표 함수 사용

### 스타일링

- [ ] spacing에 표준 Tailwind 스케일 사용 (`px-6` = 24px, NOT `px-24` = 24px)
- [ ] `rem` 기반 fontSize 없음
- [ ] 하드코딩 색상 없음 — 디자인 토큰 사용
- [ ] 이모지 / Ionicons 사용 없음 — SVG import 사용 (`@assets` alias)

### 라우팅

- [ ] `router.push(path as any)` 없음 → `toHref()` 사용

### 목록 렌더링

- [ ] `key={index}` 없음 → `key={item.id}` 사용

### Mock 데이터

- [ ] Mock 코드에 `@todo API 연동 시 교체` 주석 명시

### 접근성

- [ ] 인터랙티브 컴포넌트에 `accessibilityRole` + `accessibilityLabel` 추가 (`<Pressable>` 필수)
- [ ] `accessibilityLabel`은 사용자에게 자연스러운 한국어 설명 (영문·코드명 사용 금지)
- [ ] `<Text>` 내 줄바꿈에 `<br/>` 사용 없음 → `{'\n'}` 사용 (§10.7)

### 문서 동기화

- [ ] 코드 변경과 관련된 `docs/` 문서가 있으면 함께 갱신 (폴더 트리, 컴포넌트 API, 패키지 버전 등)
- [ ] 파일 추가/삭제 시 `ARCHITECTURE.md` 폴더 트리 반영 여부 확인
- [ ] 신규 shared 컴포넌트 추가 시 `COMPONENT-GUIDE.md`에 Props/사용 예시 기재

---

## 참고 문서

- [ARCHITECTURE.md](./ARCHITECTURE.md) — 레이어 구조, 의존성 방향
- [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) — shared/ui 컴포넌트 사용법
- [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) — 개발 패턴 (API, 폼, 네비게이션)
- [SETUP-GUIDE.md](./SETUP-GUIDE.md) — 개발 환경 구축
- [../../packages/design-token/README.md](../../packages/design-token/README.md) — 디자인 토큰 (design-token)
