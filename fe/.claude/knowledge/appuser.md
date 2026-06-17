# appUser(moggoji) 레퍼런스

> 현재 코드베이스 기준. 실제 코드가 항상 진실.

## NativeWind 강제 규칙

- `<Text variant="m-7">` 필수 — className으로 fontSize 지정 금지 (Pretendard fontFamily 미적용됨)
- dynamic class 금지: `className={\`mt-${size}\`}` → `spacingMap[size]` 또는 `cn()`
- SafeArea: 전체 화면 페이지는 `useSafeAreaInsets()` + style. 고정 pt-20 금지

## UX 인프라 (코드에서 파생 불가능한 규칙)

- `Popup variant="half"` 신규 금지 → `AppBottomSheet` 사용
- `FlatList` 신규 지양 → `AppList` 사용 (예외: Animated.FlatList 캐러셀)
- `AppBottomSheet.onBeforeClose`: 드래그/백드롭 탭에는 미적용 (X/확인 버튼만)
- Button 컴포넌트는 style prop 미지원. paddingBottom 필요 시 View wrapper
- `Haptics.*` 직접 호출 금지 → `haptic.*` 경유
- `BottomButtonLayout`: `react-native-keyboard-controller`의 `KeyboardAwareScrollView` + `KeyboardStickyView` 조합. 내부에 별도 ScrollView 중첩 금지
- 탭바 숨김: `app/(app)/_layout.tsx` 가 `shouldHideAppTabBar`(`shared/lib/tabBarVisibility.ts`)로 라우트별 `tabBarStyle: display:none` 을 **선언적** 적용. 화면에서 명령형으로 숨기지 말 것 (전환 후 하단 점프 발생)

## 성능 (React.memo)

- 리스트 아이템 컴포넌트(부모 FlatList/AppList/ScrollView 리렌더 시 불필요 재렌더 방지)·`shared/ui` 기본 UI 컴포넌트는 `React.memo` 적용. memo 시에도 `displayName` 필수. (사람용 예시: `docs/COMPONENT-GUIDE.md` Rule 1-6)

## Expo Router

- `router.push(path as any)` · `as Href` 금지 → `toHref()` 유틸 경유 (`@/shared/lib/router`)
- **초대 딥링크**: `app/(auth)/invite/[clientNameEnglish].tsx` — URL `/(auth)/invite/{clientNameEnglish}?email=`(선택). `useGetInviteInfo`·`signupStore`(`clientNameEnglish`, `inviteToken`, `inviteUserNo` 등)와 연계.
- **초대 에러 UX (AU-7 잔여)**: webAdmin `inviteApiError.ts`와 동일 server-docs 분기 — `31804` 로그인 유도, stale `31801`·`31802`·`31805`·`31806` 목록 정리. appUser는 toast + Expo Router.

## 인증 Step 시스템

- `APP_PLATFORM=app` stepNo 매핑: 2→select-org, 3→participation, 4→uniform, 5→schedule, 99→`/(app)/today`
- 구현: `applyAppLoginStepResult.ts` (APP_PLATFORM=app) · `applyWebClientLoginResult.ts` (APP_PLATFORM=web)
- `loginStepSnapshotStore`: Step 3~5 stepData 라우트 간 공유 캐시
- `router.replace()` 동일 URL no-op → Zustand `setSnapshot(result)`으로 리렌더 유도
- `authFlowStore`: 다단계 상태 (`foundEmailList`, `resetPwData`, `clientSelectList`)

## 한국어 용어 통일

- 8개 매핑: 고객사→회사, 부서→조직, 타입→유형(비즈 문맥), 멤버→구성원, 참여→참가, 참가자이름→참가자명(별명), 대표자명→대표자 성명, 대표 전화번호→대표전화번호
- **변경 금지**: 영문 식별자, 약관 원문, TypeScript "type" 기술용어

## SVG · assets

- `@assets/` alias 사용 (NOT `@/assets`) — `import IconBack from '@assets/images/icons/icon_back.svg'`
- `.ts` 파일: `require('.../icon.svg').default`

## 참고

- PII 마스킹 해제: appUser에서 USER(U) 역할 차단 → 호출 대상 아님 (webAdmin 전용)
- babel alias: `@repo/common-code`가 `@repo/design-token`보다 먼저 (prefix collision)


---

## UX 인프라 컴포넌트 (props·함정 — COMPONENT-GUIDE 상세)


바텀 시트(`AppBottomSheet`), 리스트(`AppList`), 이미지(`AppImage`), 햅틱(`haptic`) 등 인프라 공통 컴포넌트입니다.

---

### AppBottomSheet

`@gorhom/bottom-sheet`의 `BottomSheetModal` 기반 바텀 시트. 네이티브 드래그 제스처, 백드롭 탭 닫기, 스크롤 가능한 내부 컨텐츠를 지원합니다.

`Popup variant="half"`를 대체합니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `open` | `boolean` | - | 열림 상태 (필수) |
| `onOpenChange` | `(open: boolean) => void` | - | 상태 변경 콜백 (필수) |
| `title` | `string` | - | 헤더 제목 |
| `showClose` | `boolean` | `true` | X 닫기 버튼 표시 |
| `children` | `ReactNode` | - | 바텀 시트 내용 (필수) |
| `snapPoints` | `(string \| number)[]` | `['50%']` | 스냅 지점 목록 (`dynamicSizing`이면 생략 가능) |
| `dynamicSizing` | `boolean` | `false` | 콘텐츠 높이에 따라 자동 사이즈 조절 (`enableDynamicSizing`). 최대 화면의 92%, 확인 버튼이 footer로 분리됨 |
| `confirmText` | `string` | `'확인'` | 하단 확인 버튼 텍스트 |
| `onConfirm` | `() => void \| Promise<void>` | - | 확인 버튼 핸들러 |
| `confirmDisabled` | `boolean` | `false` | 확인 버튼 비활성화 |
| `hideConfirm` | `boolean` | `false` | 확인 버튼 강제 숨김 |
| `onBeforeClose` | `() => boolean \| Promise<boolean>` | - | X 버튼·확인 버튼 닫기 전 검증 (false 반환 시 닫기 취소). 드래그/백드롭 탭에는 미적용 |

**주의 사항**

- `GestureHandlerRootView`·`BottomSheetModalProvider`가 앱 루트에 있어야 동작 (app/_layout.tsx에 이미 설정됨).
- 내부 스크롤은 `BottomSheetScrollView`가 자동 처리 — 별도 `ScrollView` 불필요.
- **함정**: `onBeforeClose`는 X 버튼·확인 버튼에만 적용 — 드래그(pan down)·백드롭 탭으로 닫을 때는 **호출되지 않는다**. 정본 `shared/components/app-bottom-sheet.tsx`.

---

### ScreenBottomSheet

`@gorhom/bottom-sheet`의 `BottomSheet`(비모달) 기반 바텀시트. 지도 등 풀스크린 콘텐츠 위에 고정되어 핸들 드래그로 스냅 이동합니다. `AppBottomSheet`(모달)와 달리 백드롭이 없고 화면에 항상 존재합니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `children` | `ReactNode` | - | 바텀시트 내용 (필수) |
| `snapPoints` | `(string \| number)[]` | - | 스냅 지점 목록 (미지정 시 `[28, openSnapPoint]`) |
| `openSnapPoint` | `string \| number` | `'44%'` | `snapPoints` 미지정 시 열림 높이 |
| `initialIndex` | `number` | `1` | 초기 스냅 인덱스 |
| `enablePanDownToClose` | `boolean` | `false` | 아래로 당겨 완전 닫기 허용 |
| `onChange` | `(index: number) => void` | - | 스냅 인덱스 변경 콜백 |
| `style` | `StyleProp<ViewStyle>` | - | BottomSheet 루트 스타일 |
| `bottomInset` | `number` | - | 하단 인셋 |

정본 `shared/components/screen-bottom-sheet.tsx`.

**AppBottomSheet와의 차이**

| 항목 | `AppBottomSheet` | `ScreenBottomSheet` |
|------|-----------------|-------------------|
| 타입 | 모달 (백드롭 있음) | 비모달 (화면에 항상 존재) |
| 기반 | `BottomSheetModal` | `BottomSheet` |
| 용도 | 팝업 대체, 선택 시트 | 지도 위 정보 패널 |
| 닫기 | 백드롭 탭/드래그 | 최소 스냅(피크)까지만 |

---

### AppList

`@shopify/flash-list v2` 래퍼. `FlatList`를 대체하며 로딩 스켈레톤(`isLoading`)과 빈 상태(`emptyComponent`)를 내장합니다.

`FlatList`를 대체합니다.

**Props** (`FlashListProps<T>` 확장)

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `renderItem` | `ListRenderItem<T>` | - | 아이템 렌더 함수 (필수) |
| `isLoading` | `boolean` | `false` | `true`이면 SkeletonRect 6개 표시 |
| `emptyComponent` | `ReactNode` | - | 데이터 없을 때 표시 (`ListEmptyComponent` 대체) |
| `skeletonItemHeight` | `number` | - | 로딩 스켈레톤 아이템 높이(dp). FlashList v2에서는 리스트 성능에 영향 없음 — 스켈레톤 높이 힌트 전용 |

`FlashListProps<T>`의 모든 prop(`data`, `keyExtractor`, `contentContainerStyle` 등)을 그대로 사용. **함정**: `key`는 `keyExtractor={(item) => item.id}` — `index` 금지(CLAUDE.md). 정본 `shared/components/app-list.tsx`.

---

### AppImage

`expo-image` 래퍼. 자동 캐싱, blur hash placeholder, fallback 이미지를 지원합니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `uri` | `string \| null` | - | 이미지 URL |
| `style` | `StyleProp<ImageStyle>` | - | 이미지 스타일 |
| `className` | `string` | - | NativeWind className |
| `contentFit` | `ImageContentFit` | `'cover'` | 이미지 맞춤 방식 (`'cover'`, `'contain'`, `'fill'` 등) |
| `placeholder` | `string` | - | blur hash 문자열 또는 로컬 이미지 경로 |
| `fallback` | `ImageSource` | - | uri 로드 실패 시 표시할 fallback 이미지 |

> `uri`가 `null`이어도 안전(`fallback` 표시). `placeholder`는 blur hash 문자열(서버가 업로드 시 반환, 없으면 생략 — [blurha.sh](https://blurha.sh)). 정본 `shared/components/app-image.tsx` · §5.9.

---

### BootScreen

앱 부팅 스플래시 오케스트레이션 컴포넌트. 정적 PNG → Lottie 애니메이션 시퀀스를 담당하며 `app/index.tsx`에서 부팅 플로우(`useBootFlow`) 완료 전까지 화면을 가립니다.

**Props**

| prop | 타입 | 기본값 | 설명 |
|------|------|--------|------|
| `message` | `string` | - | 빈 문자열이면 메시지 영역 숨김 |
| `description` | `string` | - | 부가 설명 텍스트 |
| `actionLabel` | `string` | - | 액션 버튼 레이블 |
| `onPressAction` | `() => void` | - | 액션 버튼 핸들러 |
| `showSpinner` | `boolean` | - | 스피너 표시 여부 |
| `fullScreen` | `boolean` | - | 스플래시 이미지를 화면 전체에 표시 (네이티브 스플래시 재현) |
| `onLottieVisualReady` | `() => void` | - | `fullScreen`: 정적 PNG 레이아웃 확정 후 콜백 (네이티브 스플래시 숨김 타이밍) |
| `onLottieAnimationFinish` | `() => void` | - | `fullScreen`: Lottie 1회 재생 완료 콜백 |

> `app/index.tsx`에서 `useBootFlow` 완료 전까지 표시(`fullScreen`+Lottie 콜백), 오류 시 `message`+`actionLabel`+`onPressAction`으로 재시도 UI. 정본 `shared/components/boot-screen.tsx`.

---

### haptic (shared/lib)

`expo-haptics` 래퍼 유틸. `shared/ui` 컴포넌트가 아니라 `@/shared/lib`에서 import합니다. **`Haptics.*`를 직접 호출하지 않고 항상 `haptic.*`를 사용**합니다.

**메서드**

| 메서드 | 기반 | 사용 상황 |
|--------|------|----------|
| `haptic.press()` | `ImpactFeedbackStyle.Light` | 버튼 클릭, 탭 선택, 항목 선택 |
| `haptic.success()` | `NotificationFeedbackType.Success` | 저장 완료, 참가 확정 |
| `haptic.warning()` | `NotificationFeedbackType.Warning` | 확인 다이얼로그, 주의 상황 |
| `haptic.error()` | `NotificationFeedbackType.Error` | API 오류, 유효성 검사 실패 |

> **금지**: `import * as Haptics from 'expo-haptics'` 직접 호출 — iOS/Android 차이·상수 매핑은 `haptic` 유틸이 관리(CLAUDE.md NativeWind 규칙 6). 결과별 햅틱은 feature 훅 내부에서(FRONTEND-DEVELOPMENT-GUIDE §9-C). 정본 `shared/lib/haptic.ts`.

---


---

## API 클라이언트 핵심 동작 (`@repo/api` getHttpClient — ARCHITECTURE 상세)


| 상황 | 동작 |
|------|------|
| 요청 | `authStorage.getToken()` Bearer 자동 주입 |
| `success:false` / `code!==1` / 네트워크 단절 | `ApiError` / `NETWORK_ERROR` reject |
| JWT 에러(11001~11999)/UNAUTHORIZED(92001) + 비공개 | silent refresh 시도 |
| refresh 성공 | accessToken·refreshToken 모두 갱신 |
| refresh 실패 | `authStorage.clearAll()` + `useAuthStore.reset()` → `/login` |
| 공개 API(`PUBLIC_API_PATHS`) | JWT 에러 시 `handleAuthError` 생략, 에러만 reject |

**PUBLIC_API_PATHS**: `mobileAuth/` · `signup/` · `account/getFindId` · `account/updateResetPassword` · `login` · `invite/getInviteInfo` · `invite/updateAcceptInviteNoAuth` · `invite/updateRejectInviteNoAuth` · `invite/insertSignup`

**refresh**: `POST /app/v1/session/refresh` — req `{ refreshToken }`, res `{ accessToken, refreshToken, expiresInSeconds }`.


---

## 서버 API 유의사항 (ARCHITECTURE 부록 상세)


- **필드명**: 시각·타임스탬프=`*At`(`regAt`·`modAt` 등), 비즈니스 날짜(YYYYMMDD)=`*Date`(`startDate`·`eventDeadlineDate` 등).
- **PII 마스킹 해제**: USER(U) 역할은 `36002` 차단 → appUser는 PII 해제 UI 없음. `@repo/api/pii-mask-unlock`은 webAdmin 전용.
- **mobileAuth authType**: `insertSmsAuth`/`updateSmsAuthVerify`(공개)=SU·FI·FP, `insertAuthSmsAuth`/`updateAuthSmsAuthVerify`(인증)=CP·CW·MU. appUser는 MU 미사용.
- **Weather**: `POST /today/getToday` 응답 `weatherInfo`(`weatherCategoryCode`·`maxTempC`·`minTempC`). 위젯 `features/today/ui/Weather.tsx`. `weatherCategoryCode`(13종)→`assets/images/icons/weather/{CODE}.svg`. 지역명·국가는 서버 추가 예정.
- **event-close-strategy**: 행사마감 기반 편집 게이트 스펙 승인, **서버 API 미반영** → 프론트 선행 작업 없음.
- **에러코드** (`@repo/api` `BIZ_ERROR_CODES`·`AUTH_ERROR_CODES`): `31006` SAME_CLIENT_SWITCH · `31014~31019` REFRESH_TOKEN_*(31017 DEVICE_CONFLICT→Alert 후 강제 로그아웃) · `38002` PII rate limit(appUser 해당 없음).


---

## 상태 관리 상세 — queryKey 규칙·Zustand 구독/접근 (CONVENTION §7.2~7.4)


각 도메인은 `queryKeys.ts` 파일에 queryKey 상수를 정의합니다. 일반적으로 `features/{domain}/queryKeys.ts`에 두며, **features 간 공유되는 도메인 자산은 `entities/{domain}/queryKeys.ts`로 승격**합니다 (events 도메인 등). 인라인 문자열 배열 대신 이 상수를 import해 사용합니다.

> **예외 (mutation-only 도메인)**: `features/auth` 와 같이 `useMutation` 만 사용하고 `useQuery`/`invalidate` 가 없는 도메인은 `queryKeys.ts` 파일을 두지 않는다. 추후 query 가 추가될 때 함께 생성한다.

**명명 규칙**:
- **고정 키** (파라미터 없음): `SCREAMING_SNAKE_CASE` — `USER_CONTEXT_QUERY_KEY`, `INVITE_INFO_QUERY_KEY_BASE`(접두사 무효화용)
- **팩토리 함수** (파라미터 포함): `camelCase` — `eventsDetailQueryKey(id)`, `inviteInfoQueryKey(clientNameEnglish, inviteEmail)`

정본 상수는 각 도메인 소스(`entities/event/queryKeys.ts`·`entities/user/queryOptions.ts`·`features/{myinfo,notification,invitation}/queryKeys.ts`)에 있다. 패턴만:

```ts
// 고정 키 (SCREAMING_SNAKE_CASE) · 팩토리 함수 (camelCase, 파라미터 포함)
export const USER_CONTEXT_QUERY_KEY = ['user', 'context'] as const
export const eventsDetailQueryKey = (id: string | undefined) => ['events', 'detail', id] as const

// 사용 — 인라인 문자열 배열 금지, 상수/팩토리 import 후 사용
queryKey: eventsDetailQueryKey(id)
queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
```

### 7.3 Zustand 선택적 구독

불필요한 리렌더링을 방지하기 위해 필요한 값만 선택합니다:

```ts
// Good — 필요한 값만 선택
const setAuthenticated = useAuthStore((s) => s.setAuthenticated)
const isAuthenticated = useAuthStore((s) => s.isAuthenticated)

// Bad — 전체 스토어 구독 (스토어의 어떤 값이 바뀌어도 리렌더)
const store = useAuthStore()
```

### 7.4 Zustand 접근 방식: 컴포넌트 vs 비컴포넌트 컨텍스트

| 컨텍스트 | 접근 방식 | 이유 |
|----------|----------|------|
| **컴포넌트 / UI** | `useStore((s) => s.value)` (셀렉터) | 값 변경 시 리렌더 필요 |
| **mutation 훅 onSuccess/onError** | `useStore.getState().action()` (정적) | React 렌더링 외부, 리렌더 불필요 |
| **useCallback 내부** | `useStore.getState().action()` (정적) | deps 배열에서 제외 가능, 항상 최신 상태 |

```ts
// ✅ Good — mutation 콜백은 정적 getState() (비컴포넌트), UI 는 셀렉터 (리렌더)
onSuccess: () => useToastStore.getState().success('저장되었습니다.'),
const message = useToastStore((s) => s.message)  // UI 컴포넌트

// ❌ Bad — mutation 훅에서 셀렉터 (불필요한 deps, 패턴 불일치)
const toastError = useToastStore((s) => s.error)
```
