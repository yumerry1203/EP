# moggoji 컴포넌트 개발 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **프로젝트**: moggoji/모꼬지 (참가자 모바일 앱 — React Native)

---

## 목차

1. [컴포넌트 작성 규칙](#1-컴포넌트-작성-규칙)
2. [NativeWind 스타일 가이드](#2-nativewind-스타일-가이드)
3. [shared/ui · shared/components 컴포넌트 API](#3-sharedui-sharedcomponents-컴포넌트-api)
   - [UX 인프라 컴포넌트](#ux-인프라-컴포넌트)
     - [AppBottomSheet](#appbottomsheet)
     - [ScreenBottomSheet](#screenbottomsheet)
     - [AppList](#applist)
     - [AppImage](#appimage)
     - [haptic (shared/lib)](#haptic-sharedlib)
4. [PR 전 체크리스트](#6-pr-전-체크리스트)
5. [디자인 토큰 가이드](#5-디자인-토큰-가이드)

---

## 1. 컴포넌트 작성 규칙

> **기본 작성 규칙(화살표 함수 + `displayName` · Props=`interface` · `shared/ui` 인터랙티브=`forwardRef` · 에러/성공 처리는 feature 훅)의 정본**: 규칙(L3)=[`appUser/CLAUDE.md` §코드 컨벤션](../CLAUDE.md), good/bad 예시=[CONVENTION.md §1~§2](./CONVENTION.md) — 이 문서에 중복 기재하지 않는다(SSOT+참조, [`/compound`](../../.claude/commands/compound.md) §2). 이 절은 **컴포넌트 고유 보강**(접근성·React.memo)만 둔다.

### Rule 1-5: 접근성 속성 명시

RN에서 스크린 리더 지원을 위해 `accessibilityRole`, `accessibilityLabel`, `accessibilityState`를 사용합니다.

```typescript
// ✅ Good
<Pressable
  accessibilityRole="button"
  accessibilityLabel="로그인"
  accessibilityState={{ disabled: isDisabled, busy: isLoading }}
  onPress={handleLogin}
>
  로그인
</Pressable>

// 탭 역할
<Pressable
  accessibilityRole="tab"
  accessibilityState={{ selected: isActive }}
>
  행사
</Pressable>

// 입력 필드
<TextInput
  accessibilityLabel="이메일 주소"
  placeholder="이메일을 입력해 주세요."
/>
```

### Rule 1-6: React.memo 적용 기준

렌더링 비용이 큰 컴포넌트 또는 부모가 자주 리렌더링되는 컴포넌트에 `React.memo`를 적용합니다.

```typescript
// ✅ Good: 리스트 아이템 — 부모(FlatList/ScrollView) 리렌더링 시 불필요한 재렌더 방지
const EventListItem = React.memo(({ event, onPress }: EventListItemProps) => {
  return <Pressable onPress={() => onPress(event.id)}><EventCard event={event} /></Pressable>
})
EventListItem.displayName = 'EventListItem'

// shared/ui/card.tsx — 기본 UI 컴포넌트는 memo 적용
const Card = React.memo(React.forwardRef<View, ViewProps>(({ className, ...props }, ref) => (
  <View ref={ref} className={cn('rounded-xl border border-input bg-background', className)} {...props} />
)))
Card.displayName = 'Card'
```

---

## 2. NativeWind 스타일 가이드

NativeWind 스타일 규칙(`cn()`·spacing·Text variant·컬러 토큰)은 **§5 디자인 토큰** + [CONVENTION.md §8](./CONVENTION.md#8-스타일링-규칙-nativewind)이 정본. 컴포넌트 작성 시 핵심만:

- 조건부 클래스는 `cn()` (`@/shared/lib/utils`) — `cn('px-4','px-6')` → `px-6`, 외부 `className` 마지막 override
- spacing = 표준 Tailwind (1 unit = 4px, `px-6`=24px). 비표준(`px-24`)·arbitrary 금지
- 텍스트는 `<Text variant="m-7">` (variant 전체 표 §5.2), 색상은 토큰 className `text-gray-1~4`·`bg-primary` 등 (전체 표 §5.3)
- 동적 class(`mt-${x}`)·하드코딩 색상 금지

### 2.6 인라인 style 사용 기준

NativeWind로 표현할 수 없는 경우에만 인라인 `style`을 사용합니다.

```typescript
// ✅ 허용: SafeArea insets 동적 값
<View style={{ paddingTop: insets.top, height: insets.top + 60 }} />

// ✅ 허용: 애니메이션 값 (Animated.Value)
<Animated.View style={{ opacity: animatedOpacity }} />

// ✅ 허용: 동적 width/height (% 계산 필요 시)
<View style={{ width: `${progress * 100}%` }} />

// ❌ Bad: NativeWind로 표현 가능한데 인라인 사용
<View style={{ padding: 24, backgroundColor: '#FFFFFF' }} />
```

---

## 3. shared/ui · shared/components 컴포넌트 API

배럴 없음 — **소스 파일 경로로 직접 import** (CONVENTION.md §4). 순수 UI 프리미티브는 `@/shared/ui/<file>`, 로직 포함 조합 컴포넌트는 `@/shared/components/<file>` 에서 가져온다.

```typescript
// 순수 UI 프리미티브
import { Button } from '@/shared/ui/button'
import { Input } from '@/shared/ui/input'
import { Badge } from '@/shared/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/shared/ui/card'
import { Text } from '@/shared/ui/text'
import { Field, FieldError, FieldLabel } from '@/shared/ui/field'
import { SkeletonRect, SkeletonText } from '@/shared/ui/skeleton'
import { ScheduleTag } from '@/shared/ui/schedule-tag'
import { PasswordRequirements } from '@/shared/ui/password-requirements'

// 로직 포함 조합 컴포넌트
import { Popup } from '@/shared/components/popup'
import { AppBottomSheet } from '@/shared/components/app-bottom-sheet'
import { ScreenBottomSheet } from '@/shared/components/screen-bottom-sheet'
import { AppList } from '@/shared/components/app-list'
import { AppImage } from '@/shared/components/app-image'
import { BootScreen } from '@/shared/components/boot-screen'
import { BottomButtonLayout } from '@/shared/components/bottom-button-layout'
import { AlertProvider } from '@/shared/components/alert-provider'
import { ToastProvider } from '@/shared/components/toast-provider'
import { ErrorBoundary } from '@/shared/components/error-boundary'
import { DateSlider } from '@/shared/components/date-slider'
import { ResultPopup } from '@/shared/components/result-popup'
import { SystemErrorPage } from '@/shared/components/system-error-page'
```

---

### Button

Pressable 기반 버튼 컴포넌트. 문자열 children은 자동으로 `Text`로 래핑됩니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `variant` | `ButtonVariant` | `'default'` | 버튼 스타일 변형 |
| `size` | `ButtonSize` | `'default'` | 버튼 크기 |
| `loading` | `boolean` | `false` | 로딩 상태 (ActivityIndicator + 비활성화) |
| `disabled` | `boolean` | `false` | 비활성화 |
| `className` | `string` | - | 컨테이너 추가 className |
| `textClassName` | `string` | - | 텍스트 추가 className |
| `onPress` | `() => void` | - | 클릭 핸들러 |
| `children` | `ReactNode` | - | 버튼 내용 |

**Variant 목록**

| variant | 배경색 | 텍스트색 | 용도 |
|---------|--------|----------|------|
| `default` | `bg-primary` | `text-white` | 주요 액션 |
| `gradient` | `bg-transparent` (LinearGradient 오버레이) | `text-white` | 브랜드 강조 액션 (단체복 선택 등) |
| `secondary` | `bg-primary-10` | `text-primary` | 보조 액션 |
| `danger` | `bg-danger` | `text-white` | 삭제, 위험 |
| `outline` | `border-primary bg-background` | `text-primary` | 아웃라인 |
| `common` | `border-gray-4 bg-background` | `text-gray-4` | 일반 취소 |
| `muted` | `border-input bg-background` | `text-gray-2` | 비활성 느낌 |
| `ghost` | `bg-transparent` | `text-foreground` | 텍스트 버튼 |

**Size 목록**

| size | 높이 | 패딩 | 모서리 |
|------|------|------|--------|
| `sm` | 28dp | px-3 | rounded-sm |
| `default` | 40dp | px-4 | rounded-sm |
| `lg` | 56dp | px-4 | rounded-md |
| `icon` | 40×40dp | - | rounded-md |

> 문자열 children은 자동 `Text` 래핑. variant·size·loading 조합은 위 표 참고 — 정본 `shared/ui/button.tsx`.

---

### Input

TextInput 기반 입력 컴포넌트. 비밀번호 토글, clear 버튼(icon_delete.svg), 아이콘을 내장합니다. RN은 lucide-react 미지원으로 SVG 아이콘 사용.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `size` | `'default' \| 'sm'` | `'default'` | 입력 크기 |
| `error` | `boolean` | `false` | 에러 상태 (빨간 테두리) |
| `readOnly` | `boolean` | `false` | 읽기 전용 (muted 배경) |
| `isPassword` | `boolean` | `false` | 비밀번호 모드 (eye 토글 버튼) |
| `clearable` | `boolean` | `!isPassword` | clear 버튼 표시 여부 |
| `startIcon` | `ReactNode` | - | 좌측 아이콘 |
| `endIcon` | `ReactNode` | - | 우측 아이콘 (clearable/eye와 공존) |
| `containerClassName` | `string` | - | 외부 컨테이너 className |
| `className` | `string` | - | TextInput className |

> `clearable` 기본 `!isPassword`(비번 모드는 eye 토글). RHF 연동은 `Controller`로 `value`/`onChangeText`/`onBlur` 바인딩 — FORM_VALIDATION_GUIDE §2 패턴 동일. 정본 `shared/ui/input.tsx`.

---

### Popup

RN Modal 기반 팝업. `variant="default"` (전체 화면)과 `variant="half"` (바텀 시트) 두 가지 형태를 지원합니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `open` | `boolean` | - | 팝업 열림 상태 (필수) |
| `onOpenChange` | `(open: boolean) => void` | - | 상태 변경 콜백 (필수) |
| `title` | `string` | - | 팝업 제목 |
| `variant` | `'default' \| 'half'` | `'default'` | 팝업 타입 (`half`는 deprecated — `AppBottomSheet` 또는 `ScreenBottomSheet` 사용 권장) |
| `footerVariant` | `'default' \| 'rounded-none'` | `'default'` | 푸터 모서리 스타일 |
| `cancelText` | `string` | `'취소'` | 취소 버튼 텍스트 |
| `confirmText` | `string` | `'확인'` | 확인 버튼 텍스트 |
| `onCancel` | `() => void` | - | 취소 핸들러 (없으면 버튼 숨김) |
| `onConfirm` | `() => void` | - | 확인 핸들러 (없으면 버튼 숨김) |
| `confirmDisabled` | `boolean` | `false` | 확인 버튼 비활성화 |
| `closeOnConfirm` | `boolean` | `true` | 확인 클릭 시 자동 닫기 |
| `hideCancel` | `boolean` | `false` | 취소 버튼 숨김 |
| `hideConfirm` | `boolean` | `false` | 확인 버튼 숨김 |
| `showClose` | `boolean` | `true` | X 버튼 표시 여부 |
| `showHeader` | `boolean` | `true` | 헤더 표시 여부 |
| `onBeforeClose` | `() => boolean \| Promise<boolean>` | - | 닫기 전 검증 (false 반환 시 닫기 취소) |
| `bgGradient` | `boolean` | `false` | body 배경 옅은 primary tint |

> **함정**: `onBeforeClose`가 `false` 반환 시 닫기 취소(미저장 변경 가드). `onCancel`/`onConfirm` 미전달 시 해당 버튼 숨김. `variant="half"`는 deprecated → `AppBottomSheet`/`ScreenBottomSheet` 사용. 정본 `shared/components/popup.tsx`.

---

### Badge

상태, 카테고리 등을 표시하는 인라인 뱃지 컴포넌트.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `variant` | `BadgeVariant` | `'default'` | 뱃지 스타일 |
| `className` | `string` | - | 컨테이너 className |
| `textClassName` | `string` | - | 텍스트 className |

**Variant 목록**

| variant | 배경 | 텍스트 | 용도 |
|---------|------|--------|------|
| `primary` | `bg-primary` | `text-white` | 참가 확정 |
| `primary-light` | `bg-primary-10` | `text-primary` | 연한 강조 |
| `primary-outline` | `border-primary` | `text-primary` | 아웃라인 강조 |
| `secondary` | `bg-secondary` | `text-white` | 보조 상태 |
| `secondary-light` | `bg-secondary-10` | `text-secondary` | 연한 보조 |
| `secondary-outline` | `border-secondary` | `text-secondary` | 보조 아웃라인 |
| `common` | `bg-gray-4` | `text-white` | 일반 강조 |
| `common-outline` | `border-gray-4` | `text-gray-4` | 일반 아웃라인 |
| `success` | `bg-point-success` | `text-white` | 완료 |
| `danger` | `bg-danger` | `text-white` | 에러, 불참 |
| `default` | `bg-disabled` | `text-gray-3` | 기본 회색 |
| `outline` | `border-gray-2` | `text-gray-3` | 아웃라인 |
| `disabled` | `bg-disabled opacity-60` | `text-gray-1` | 비활성 |

> **하위 호환 variant**: `greenDeep`→`primary`, `greenLight`→`primary-light`, `greenBorder`→`primary-outline`, `blueDeep`→`secondary`, `blueLight`→`secondary-light`, `blueBorder`→`secondary-outline`, `gray`→`default`, `green`→`secondary-light`. 신규 코드에서는 위 표의 variant만 사용할 것.

---

### Card

컨테이너 카드. compound: `Card` / `CardHeader` / `CardTitle` / `CardDescription` / `CardContent` / `CardFooter` (`@/shared/ui/card`). 내부 텍스트는 `Text variant=...`로 감싼다.

---

### Checkbox

controlled/uncontrolled 모두 지원.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `checked` | `boolean` | - | 체크 상태 (controlled) |
| `onValueChange` | `(checked: boolean) => void` | - | 상태 변경 콜백 |
| `label` | `ReactNode` | - | 라벨 |
| `error` | `boolean` | `false` | 에러 상태 |
| `disabled` | `boolean` | `false` | 비활성화 |
| `accessibilityLabel` | `string` | - | 스크린 리더 레이블 |

> RHF 연동은 `Controller`로 `checked`/`onValueChange` 바인딩. 정본 `shared/ui/checkbox.tsx`.

---

### Radio

라디오 버튼 그룹. `variant="default"`(기본)·`variant="list"`(카드 스타일).

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `items` | `RadioItem[]` | - | 라디오 아이템 목록 (필수) |
| `value` | `string` | - | 현재 선택값 |
| `onChange` | `(value: string) => void` | - | 변경 콜백 |
| `variant` | `'default' \| 'list'` | `'default'` | 레이아웃 타입 |
| `disabled` | `boolean` | `false` | 전체 비활성화 |

> `RadioItem`: `{ value, label, description?, disabled? }`. `variant="list"`는 `description`을 카드 스타일로 표시. 정본 `shared/ui/radio.tsx`.

---

### Switch

토글 스위치(controlled/uncontrolled). props `checked`/`onValueChange`/`label`/`disabled`/`accessibilityLabel`. 정본 `shared/ui/switch.tsx`.

---

### Tabs

compound: `Tabs`(`value`/`onValueChange` 또는 `defaultValue`) / `TabsList`(`scrollable`=탭 많을 때 가로 스크롤) / `TabsTrigger`(`value`) / `TabsContent`(`value`). 정본 `shared/ui/tabs.tsx`.

---

### Field, FieldLabel, FieldError, FieldDescription, FieldSuccess

폼 필드 래퍼. compound: `Field`(`orientation` `vertical`(기본)/`horizontal`) / `FieldLabel` / `FieldError`(`errors` 배열) / `FieldSuccess` / `FieldDescription`. Input·Radio 등을 감싸 에러/성공 메시지를 표시. `FieldError`는 `errors` 배열 또는 children 직접 전달. 정본 `shared/ui/field.tsx`.

---

### Text

**variant** prop으로 StyleSheet 기반 타이포그래피(design-token). **반드시 `@/shared/ui`의 `Text`만** 사용 — `react-native`의 `Text` 직접 사용 시 Pretendard 폰트 미적용(NativeWind 강제 규칙 1, CLAUDE.md). 색상·레이아웃은 `className`(`<Text variant="m-9" className="text-gray-2">`). variant 표는 §5.2.

---

### DetailHeader

상세 페이지용 헤더. 뒤로가기 버튼 + 타이틀, SafeArea insets 자동. `title` + `onBack`(미지정 시 `router.back()` 자동). 미저장 가드는 `onBack`에서 `showConfirm` 후 분기. 정본 `shared/ui/detail-header.tsx`.

---

### TabHeader

탭 화면용 상단 헤더(뒤로가기 없음, SafeArea 자동). `title` + `rightAction`(우측 액션 노드). 정본 `shared/ui/tab-header.tsx`.

---

### FloatingAnchorButton

스크롤 앵커로 이동하는 플로팅 버튼. `show=false`면 `null` 반환. props `show`/`onPress`/`label`. 화면 하단 absolute 배치. 정본 `shared/ui/floating-anchor-button.tsx`.

---

### SkeletonRect, SkeletonText

shimmer 내장 스켈레톤. `SkeletonRect`(`width`/`height`/`className` — radius·여백) · `SkeletonText`(`lines`/`lineHeight`/`lastLineRatio` — 마지막 줄 너비 비율). 정본 `shared/ui/skeleton.tsx`.

---

### ScheduleTag

일정 유형 태그. **SVG 아이콘 + 라벨** 표시 (기본). CONVENTION §10.3 이모지 금지에 따라 SVG 사용.

**타입 목록**

| type | 아이콘 | 라벨 |
|------|--------|------|
| `move` | tag_move | 이동 |
| `meal` | tag_meal | 식사 |
| `party` | tag_party | 연회 |
| `tour` | tag_tour | 투어 |
| `education` | tag_education | 교육 |
| `room` | tag_room | 객실 |
| `etc` | tag_etc | 기타 |

props `type`(위 표) + `className`. SVG 아이콘 + 라벨(이모지 금지, CONVENTION §10.3). 정본 `shared/ui/schedule-tag.tsx`.

---

### AlertProvider, ToastProvider

전역 알림 — 앱 루트(`RootLayoutContent`) 마운트. `ToastProvider`(`toast.success/error/warning`) · `AlertProvider`(`showConfirm`/`showAlert`). Provider 중첩 순서는 CLAUDE.md §Provider 순서·ARCHITECTURE §2-A 정본.

---

### BottomButtonLayout

하단 고정 버튼 레이아웃. `react-native-keyboard-controller`의 `KeyboardAwareScrollView` + `KeyboardStickyView`를 사용하여 키보드가 올라올 때 본문이 자동 스크롤되고 버튼이 키보드 위에 고정됩니다. SafeArea bottom insets도 자동으로 처리합니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `children` | `ReactNode` | - | 스크롤되는 본문 영역 (필수) |
| `button` | `ReactNode` | - | 하단에 고정할 버튼(또는 액션 영역) |
| `className` | `string` | - | 루트 컨테이너 className |
| `contentClassName` | `string` | - | 본문 영역(KeyboardAwareScrollView) className |
| `buttonClassName` | `string` | - | 하단 버튼 영역 className |

**동작 원리**:
- 본문: `KeyboardAwareScrollView`로 포커스된 입력이 키보드에 가려지지 않게 자동 스크롤
- 하단 버튼: `KeyboardStickyView`로 키보드 위에 고정 (키보드 닫힘 시 SafeArea bottom insets 자동 적용)
- `useKeyboardState`로 키보드 가시 상태를 감지하여 동적으로 SafeArea 패딩 조절

> **함정**: `children` 안에 별도 `ScrollView`를 넣지 않는다 — `BottomButtonLayout` 자체가 `KeyboardAwareScrollView`로 본문을 감싸 중첩 스크롤이 발생한다. 정본 `shared/components/bottom-button-layout.tsx`.

---

## UX 인프라 컴포넌트

> AppBottomSheet · ScreenBottomSheet · AppList · AppImage · BootScreen · haptic — props·내부 동작·함정(onBeforeClose 미적용 케이스 등) 상세는 [`.claude/knowledge/appuser.md` §UX 인프라 컴포넌트](../../.claude/knowledge/appuser.md) 참조 (MR 리뷰용). 강제 규칙은 [appUser/CLAUDE.md](../CLAUDE.md).

## 5. 디자인 토큰 가이드

> **전체 토큰**: [@repo/design-token README](../../packages/design-token/README.md)

### 5.1 설정 구조

moggoji `tailwind.config.js`는 `nativewind/preset` + `@repo/design-token/tailwind/preset.native.cjs`(RN 전용, CJS)를 presets로 사용한다(CLAUDE.md §Tailwind 설정 주의).

**preset.native.js vs preset.js의 차이**:

| 항목 | preset.js (Web) | preset.native.js (RN) |
|------|----------------|----------------------|
| spacing | `value/10` rem | 숫자 그대로 (px) |
| fontSize | `value/10` rem | `'${value}px'` |
| fontFamily | Web fallback 배열 | TTF 파일명 단일 |
| shadow | CSS boxShadow | 없음 (StyleSheet로 처리) |
| keyframes | accordion 등 | 없음 |

### 5.2 Typography — Text variant

RN에서 NativeWind의 `fontSize` 클래스는 RN Web에서 완벽히 적용되지 않습니다.
Pretendard는 fontWeight별로 별도 TTF가 필요해 fontFamily를 직접 지정해야 합니다.
**이 두 가지 이유로 moggoji는 `Text` 컴포넌트의 `variant` prop으로 타이포그래피를 적용합니다.**

```tsx
import { Text } from '@/shared/ui/text'

<Text variant="m-1">대제목 (26px, SemiBold)</Text>
<Text variant="m-7">본문 (16px, Medium)</Text>
<Text variant="m-11">보조 (14px, Regular)</Text>

// className — 색상, 레이아웃만 NativeWind로
<Text variant="m-7" className="text-foreground flex-1">본문</Text>
```

**variant 전체 목록**

| variant | fontSize | lineHeight | fontWeight |
|---------|----------|------------|------------|
| title-1 | 32px | 46px | SemiBold |
| title-2 | 32px | 46px | Medium |
| title-3 | 24px | 32px | SemiBold |
| title-4 | 20px | 30px | SemiBold |
| title-5 | 20px | 30px | Medium |
| title-6 | 18px | 28px | SemiBold |
| title-7 | 18px | 28px | Medium |
| title-8 | 16px | 28px | SemiBold |
| m-1 | 26px | 38px | SemiBold |
| m-2 | 20px | 30px | SemiBold |
| m-3 | 20px | 30px | Medium |
| m-4 | 18px | 28px | SemiBold |
| m-5 | 18px | 28px | Medium |
| m-6 | 16px | 28px | SemiBold |
| m-7 | 16px | 28px | Medium |
| m-8 | 16px | 28px | Regular |
| m-9 | 14px | 24px | SemiBold |
| m-10 | 14px | 24px | Medium |
| m-11 | 14px | 24px | Regular |
| m-12 | 12px | 24px | Regular |
| body-1 | 16px | 28px | Medium |
| body-2 | 16px | 28px | Regular |
| body-3 | 14px | 20px | SemiBold |
| body-4 | 14px | 20px | Medium |
| body-5 | 14px | 20px | Regular |
| body-6 | 12px | 20px | SemiBold |
| body-7 | 12px | 20px | Medium |
| body-8 | 12px | 20px | Regular |

**금지 패턴**

```tsx
// Bad: style로 직접 fontSize 지정
<Text style={{ fontSize: 16 }}>본문</Text>

// Bad: NativeWind className으로 fontSize 지정 (variant 없이)
<Text className="text-m-7">본문</Text>

// Good: variant + className 조합
<Text variant="m-7" className="text-gray-2">본문</Text>
```

**Input (단일 줄)**: typography 토큰(m-11 등)은 lineHeight가 본문용(24px)이라 단일 줄 Input에서 텍스트가 밀림. Input 컴포넌트는 `lineHeight: 14`(fontSize와 동일) + `includeFontPadding: false`(Android)로 수직 정렬.

### 5.3 색상

NativeWind className으로 사용합니다.

```tsx
// Primary
<View className="bg-primary" />              // #11C5A7
<View className="bg-primary-10" />           // 극연한 민트
<View className="bg-primary-20" />           // 연한 민트

// Gray — 1(밝음)~4(어두움)
<Text className="text-gray-1" />   // #999999
<Text className="text-gray-2" />   // #666666
<Text className="text-gray-3" />   // #444444
<Text className="text-gray-4" />   // #1A1A1A

// Semantic
<Text className="text-danger" />
<View className="border border-input" />
<View className="bg-muted" />
<View className="bg-foreground-overlay" />  // 모달 딤
```

**NativeWind 불가 영역 (style prop 사용)**

```tsx
import { colors } from '@/shared/config/theme'

screenOptions={{ headerStyle: { backgroundColor: colors.primary } }}
<ActivityIndicator color={colors.primary} />
```

### 5.4 Spacing

표준 Tailwind 스케일 사용 (1 unit = 4px). `mt-N` = N x 4px.

### 5.5 Border Radius

```tsx
<View className="rounded-sm" />    // 4px
<View className="rounded-md" />    // 8px
<View className="rounded-lg" />    // 12px
<View className="rounded-xl" />    // 16px
<View className="rounded-card" />  // 20px (행사 카드 등)
<View className="rounded-2xl" />   // 24px
<View className="rounded-3xl" />   // 32px
<View className="rounded-full" />  // 원형
```

**금지**: `rounded-[25.6px]`, `rounded-[20px]` 등 arbitrary 값.

### 5.6 Shadow

RN에서 NativeWind shadow 클래스는 불완전합니다. `theme.ts`의 `shadows` 프리셋을 `style` prop으로 사용합니다.

```tsx
import { shadows } from '@/shared/config/theme'

<View style={shadows.default} />   // 카드
<View style={shadows.md} />        // 모달
<View style={shadows.sm} />        // 미묘한 그림자
```

**금지**: `style={{ shadowColor: '#000', shadowOpacity: 0.08, ... }}` 인라인 직접 입력.

### 5.7 Z-Index

```tsx
import { zIndex } from '@repo/design-token/tokens'
<View style={{ zIndex: zIndex.modal }} />     // 1100
<View style={{ zIndex: zIndex.dropdown }} />  // 1000
```

### 5.8 동적 className 금지

NativeWind(Tailwind JIT)는 빌드 타임에 클래스를 스캔합니다. -> [CONVENTION.md §8.8](./CONVENTION.md#88-nativewind-dynamic-class-금지) 참조

### 5.9 AppImage — expo-image + blur hash 연동

`AppImage` 컴포넌트는 `expo-image`를 기반으로 하며, 이미지 로드 전 blur hash placeholder를 표시합니다. -> [COMPONENT-GUIDE.md §3 AppImage](#appimage) 참조

### 5.10 디자인 토큰 체크리스트

PR 전 확인:

- [ ] `<Text>` 컴포넌트에 `variant` prop 지정 (color/layout만 className)
- [ ] 하드코딩 색상 없음 -> `bg-primary-20`, `text-gray-2` 등 토큰 사용
- [ ] `rounded-[...]` arbitrary 없음 -> 토큰 사용
- [ ] shadow 인라인 없음 -> `shadows.default` 등 theme.ts 사용
- [ ] `className={\`mt-${x}\`}` 동적 문자열 없음
- [ ] NativeWind 불가 영역은 `theme.ts` colors import
- [ ] 이미지 렌더링에 `AppImage` 사용

> 관련: [packages/design-token/README.md](../../packages/design-token/README.md), [CONVENTION.md §8](./CONVENTION.md#8-스타일링-규칙-nativewind)

---

## 6. PR 전 체크리스트

### 컴포넌트 체크리스트

- [ ] Arrow Function으로 작성했는가? (function 키워드 금지)
- [ ] 모든 export 컴포넌트에 `displayName`을 명시했는가?
- [ ] Props를 `interface`로 정의했는가?
- [ ] 인터랙티브 `shared/ui` 컴포넌트에 `forwardRef`를 적용했는가? (display-only는 선택)
- [ ] 에러·성공 처리가 model 훅 내부에 있는가? (UI에서 `try/catch` 금지)
- [ ] `accessibilityRole`, `accessibilityLabel`을 명시했는가? (`<Pressable>` 필수)
- [ ] `<Text>` 내 줄바꿈에 `<br/>` 미사용 — `{'\n'}` 사용했는가? (CONVENTION §10.7)
- [ ] 리스트 아이템에 `key={item.id}`를 사용했는가? (`key={i}` 금지)
- [ ] 리스트는 `AppList`를 사용했는가? (`FlatList` 직접 사용 지양)
- [ ] 바텀 시트는 `AppBottomSheet`를 사용했는가? (`Popup variant="half"` 대신)
- [ ] 이미지는 `AppImage`를 사용했는가? (캐싱·blur hash 지원)
- [ ] 햅틱 피드백은 `haptic.*`를 사용했는가? (`Haptics.*` 직접 호출 금지)

### 스타일 체크리스트

- [ ] NativeWind `className`을 사용했는가? (인라인 style 최소화)
- [ ] `cn()`으로 조건부 클래스를 병합했는가?
- [ ] Text `variant` prop을 사용했는가? (m-*, title-*, body-*)
- [ ] `text-[16px]`, `style={{ fontSize: 16 }}` 직접 px/rem 지정을 하지 않았는가?
- [ ] 컬러 토큰(`bg-primary`, `text-foreground` 등)을 사용했는가? (하드코딩 금지)
- [ ] `shared/ui`의 `Text` 컴포넌트를 사용했는가? (react-native `Text` 직접 사용 금지)
- [ ] 화면 기본 패딩은 `px-6`(24dp)를 사용했는가? (표준 Tailwind 스케일)

### 타입 체크리스트

- [ ] `as any` 타입 캐스팅을 하지 않았는가?
- [ ] 라우터 이동 시 `toHref()`를 사용했는가? (`as any`, `as Href` 모두 금지)
- [ ] `import type`으로 타입을 구분했는가?
- [ ] `any` 타입을 사용하지 않았는가?
- [ ] `console.log`를 제거했는가?

---

## 참고

- [아키텍처 가이드](./ARCHITECTURE.md)
- [프론트엔드 개발 가이드](./FRONTEND-DEVELOPMENT-GUIDE.md)
- [컨벤션](./CONVENTION.md)
