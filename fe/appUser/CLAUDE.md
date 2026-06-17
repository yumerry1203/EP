# appUser (moggoji/모꼬지, 참가자 앱)

> Expo SDK 55 + NativeWind v4 + TanStack Query + Zustand + Expo Router

## 자동 로드 (always-on)

@./docs/README.md

> 대용량 가이드(`ARCHITECTURE`·`CONVENTION`·`COMPONENT-GUIDE` 등)는 **매 턴 자동로드하지 않는다** — per-turn 토큰 절약. 작성 시점 핵심 규칙은 이 파일에 인라인돼 있고(아래 NativeWind·코드 컨벤션), 예시·깊은 레퍼런스는 「탐색 인덱스」로 작업에 맞는 문서만 Read 한다. (4계층 소유권 맵: [`/compound`](../.claude/commands/compound.md) §2)

## 탐색 인덱스 (작업 → 읽을 문서/knowledge)

| 작업 | 읽을 것 |
|------|---------|
| web+app 공통 컨벤션 (조회훅 `useGet*`·유틸 `*.utils.ts`·폼 mode·staleTime·mutation 에러모델·**서버 필드 직소비**(VM/passthrough 리네임 금지) 교차) | `.claude/knowledge/conventions.md` |
| FSD 레이어·폴더 구조·의존성 방향 | `docs/ARCHITECTURE.md` · `.claude/knowledge/appuser.md` |
| 코드 컨벤션·네이밍·금지 패턴 (good/bad 예시) | `docs/CONVENTION.md` |
| 컴포넌트 Props·디자인 토큰 표·variant | `docs/COMPONENT-GUIDE.md` (§5 디자인 토큰) |
| 인증·토큰 refresh·Step·deviceId·초대 딥링크 | `.claude/knowledge/auth.md` (+ 아래 §인증 플로우) |
| `@repo/api` 헬퍼·필드명·에러코드·URL | `.claude/knowledge/api.md` |
| 폼 검증 (Zod + RHF) | `docs/FORM_VALIDATION_GUIDE.md` |
| 개발 전반 (API·폼·네비게이션 패턴) | `docs/FRONTEND-DEVELOPMENT-GUIDE.md` |
| Expo·EAS 빌드·OTA | `.claude/knowledge/expo.md` · `docs/SETUP-GUIDE.md` · `docs/BUILD-AND-DEPLOY.md` |
| 모노레포·Metro·빌드·의존성 보안 | `.claude/knowledge/monorepo.md` |
| 디자인 토큰 전략 | `.claude/knowledge/design-tokens.md` |

## 검증 (작업 완료 정의)

```bash
pnpm -F appUser lint && pnpm -F appUser type-check
```

- PostToolUse hook 이 Edit/Write 직후 해당 파일 `eslint --fix` 자동 실행
- 실패하면 Claude 가 에러를 받고 재시도 — 우회 시도 금지

## NativeWind 강제 규칙 (위반 시 즉시 reject)

1. **`<Text>` 는 variant prop 필수**
   ```tsx
   <Text variant="m-7" className="text-gray-2">내용</Text>
   ```
   className 으로 fontSize 지정 금지 (Pretendard fontFamily 가 미적용됨)

2. **dynamic class 금지**
   ```tsx
   className={`mt-${size}`}              // ❌
   className={cn('mt-1', size === 'lg' && 'mt-2')}  // ✅ 또는 map
   ```

3. **표준 Tailwind spacing** — `px-6` = 24px, `gap-4` = 16px, `mt-N` = N × 0.25rem (임의 px 매핑 없음)

4. **arbitrary `rounded-[...]` 금지** — radius 토큰만 (`none`/`sm`/`md`/`lg`/`xl`/`card`/`2xl`/`3xl`/`full`)

5. **FlatList 직접 import 금지** — `react-native`에서 직접 import하지 않고 `AppList`(`shared/components`) 사용

6. **`expo-haptics` 직접 import 금지** — `haptic` 유틸(`shared/lib/haptic`) 사용

7. **`@gorhom/bottom-sheet` 직접 import 금지** — `AppBottomSheet`(`shared/components`) 사용

## 코드 컨벤션 (작성 시 — good/bad 예시는 `docs/CONVENTION.md`·`docs/COMPONENT-GUIDE.md`)

- **화살표 함수 전용** (`function` 키워드 금지). 컴포넌트는 **`displayName` 필수**, **Props 는 `interface`**
- **`shared/ui` 인터랙티브 컴포넌트(Input·Button 등)는 `forwardRef`** (display-only 는 선택)
- **에러·성공 처리는 feature 훅**(`useMutation` `onSuccess`/`onError`) — **UI 에서 try/catch·toast·API 직접 호출 금지**, UI 는 `mutateAsync`/`isPending` 만
- **리스트 key = `item.id`** (`key={index}` 금지). 리스트는 `AppList`(§NativeWind 5)
- **인터랙티브(`<Pressable>` 등)는 `accessibilityRole`·`accessibilityLabel` 필수** (자연스러운 한국어 라벨)
- **`any`·`as any` 금지** — 동적 라우트는 `toHref()`. **`console.log` 금지**(`__DEV__` 가드 예외)
- **이모지·Ionicons 금지** — `@repo/icons`(공통코드 매핑) 또는 `@assets/*.svg`. **`<Text>` 줄바꿈은 `{'\n'}`**(`<br/>` 미렌더)
- **import 정렬은 ESLint(`simple-import-sort`) 자동** — 수동 정렬 금지

## 폰트 (Pretendard TTF)

- `font-sans` — Regular (Pretendard-Regular)
- `font-medium` — Medium (Pretendard-Medium)
- `font-semibold` — SemiBold (Pretendard-SemiBold)
- `font-bold` — Bold (Pretendard-Bold)
- 일반적으로 fontFamily 직접 지정보다 `Text variant`(StyleSheet) 가 fontFamily·fontSize·lineHeight 를 동시 적용하므로 우선 사용
- 위치: `assets/fonts/Pretendard-*.ttf`
- 폰트 로딩: `expo-font` plugin(`app.config.js`, 네이티브 EAS 빌드) — Expo Web 은 시스템 폰트 사용. `useFonts` 훅 사용 금지 — SplashScreen 은 auth init 만 게이트

## SVG 아이콘

- `react-native-svg-transformer` 설정됨
- **공유 아이콘** (`@repo/icons`): 공통코드 매핑·범용 아이콘. webAdmin과 동일 패키지 공유
  - named import: `import { TransportTypeBus } from '@repo/icons'`
  - 동적 lookup: `import { getCodeIcon } from '@repo/icons/map'`
  - SVG 추가 후 `pnpm generate:icons` 실행 (`pnpm install` 시 자동)
- **앱 전용 아이콘** (`@assets`): 앱에서만 쓰는 UI 아이콘
  - import: `import IconName from '@assets/images/icons/icon.svg'`
  - `.ts` 파일에서: `require('@assets/images/icons/icon.svg').default`
  - 경로: `assets/images/icons/*.svg`, `assets/images/common/*.svg`

## Tailwind 설정 주의

- `tailwind.config.js` 는 **`preset.native.cjs`** 사용 (CJS 포맷, `.default` 접근 불필요)
- `preset.native.js` (ESM) 사용 시에는 **반드시 `require(...).default`** — 누락하면 커스텀 토큰 전부 미적용

## Provider 순서 (절대 불변)

```
GestureHandlerRootView
  └─ ErrorBoundary
      └─ KeyboardProvider (`preserveEdgeToEdge` — Android edge-to-edge 호환)
          └─ QueryClientProvider
              └─ BottomSheetModalProvider
                  └─ RootLayoutContent (`Stack`·`StatusBar`·`ToastProvider`·`AlertProvider`·`SystemErrorPage`·`NumericKeyboardAccessory` — 토스트/알림/시스템에러/키패드는 Stack 밖 오버레이)
```

## shared/ui vs shared/components 분류

- **`shared/ui/`** — 순수 UI 프리미티브 (props → 렌더링, 도메인 지식 없음, 20종): Text, Button, Input, Checkbox, Radio, RadioCard, Switch, Badge, Card, Field, Skeleton, Tabs, DetailHeader, TabHeader, ScheduleTag, FloatingAnchorButton, GradientText, LoadingSpinner, PasswordRequirements, FrameSequence(`frame-sequence.tsx` + `frame-sequence.logic.ts`)
- **`shared/components/`** — 로직 포함 조합 컴포넌트 (store 소비·네이티브 래핑·인프라 오케스트레이션, 17개 항목): Popup, AppBottomSheet, ScreenBottomSheet, NoticeBottomSheet, AppList, AppImage, BootScreen, BottomButtonLayout, AlertProvider, ToastProvider, ErrorBoundary, DateSlider, NumericKeyboardAccessory, ResultPopup, CompletionInteraction, SystemErrorPage, sms-auth/
- **import 정책**: shared/{ui,components,hooks,lib,stores,providers} **모두 배럴 없음** — 소스 파일 경로로 직접 import (`@/shared/ui/button`, `@/shared/lib/utils`, `@/shared/hooks/useFloatingAnchor` 등). webAdmin 과 동일 (fe/CLAUDE.md §shared).
- **features · entities 배럴 금지**: `index.ts` 재export 파일을 만들지 않음

## UX 인프라 (shared/components)

| 모듈 | 파일 | 용도 |
|------|------|------|
| `AppBottomSheet` | `shared/components/app-bottom-sheet.tsx` | `open/onOpenChange/snapPoints` (`onBeforeClose` 는 드래그에 미적용) |
| `AppList` | `shared/components/app-list.tsx` | FlashList 기반, `isLoading/emptyComponent`, `FlatList` 대체 |
| `AppImage` | `shared/components/app-image.tsx` | expo-image 기반, `uri/placeholder/fallback/contentFit` |
| `SystemErrorPage` | `shared/components/system-error-page.tsx` | 시스템 에러(NETWORK/5xx) 풀스크린 오버레이 — app/_layout 마운트 |
| `haptic` | `shared/lib/haptic.ts` | `press/success/warning/error` — `Haptics.*` 직접 호출 금지 |
| 탭바 숨김·패딩 | `shared/lib/tabBarVisibility.ts` | `shouldHideAppTabBar` 단일 출처. 탭바는 `getAppTabBarStyle` 에서 `position:absolute`(리레이아웃 갭=회색 깜빡임 제거). **표시**: `app/(app)/_layout.tsx`(Tabs)가 라우트별 `tabBarStyle: display:none` 선언적 적용. **패딩**: 각 탭 `app/(app)/<tab>/_layout.tsx` 가 `contentStyle.paddingBottom = shouldHideAppTabBar ? 0 : useAppTabBarHeight()`(떠있는 탭바에 콘텐츠 가림 방지). 새 풀스크린 화면 = myinfo면 자동, events/today/noti면 `shouldHideAppTabBar` case에 1줄. **금지**: 화면 수동 paddingBottom(이중)·`_layout` 직접 수정·명령형 숨김 |

- Theme (shadow 등): `shared/config/theme.ts` — `Platform.select` 패턴, `import { shadows } from '@/shared/config/theme'`

## 인증 플로우 (Step 시스템)

- `LoginStepResponseV1`: `{ stepNo: 2|3|4|5|99, stepData, accessToken?, tempToken? }`
- Step 2: 회사 선택 → `/(auth)/select-org`
- Step 3/4/5: moggoji 전용 → `/(auth)/login-step/{participation,uniform,schedule}`
- Step 99: 완료 → `setAuthenticated(true)` + `/(app)/today`
- 분기 진입점: `applyAppLoginStepResult`(`shared/lib/applyAppLoginStepResult.ts`)가 `stepNo`로 라우팅
- 약관 재동의 게이트: 완료(step 99) stepData 에 `termsReagreeRequired === true` 면 `setAuthenticated` 전에 `/(auth)/terms-reagree` 로 replace (동의 완료 후 `useTermsReagree.onSuccess`가 인증·redirect)
- CLIENT_SELECT 플로우: `tempToken → authStorage.setSession → select-org → useSelectClient`
- `authFlowStore`: 다단계 상태 (`foundEmailList`, `resetPwAuthKey`·`resetPwEmail`, `clientSelectList`, `pendingReagreeTermsList`)

## Heartbeat / Device

- `useHeartbeat` 훅 — AppState 'active' 전환 시 `heartbeat()` 호출 (`(app)/_layout`)
- Cold Start 자동로그인 — `useColdStartAutoLogin`(`app/_layout`)이 저장 토큰으로 `loginToken` 재인증(403이면 RT refresh 후 1회 재시도), 실패 시 방어적 미인증 처리
- Boot stall fallback — `useBootFlow`(`app/index`)가 5초 내 초기화 미완료 시 스플래시 숨기고 재시도 UI 노출 (영구 로딩 방지)

## 자주 쓰는 경로

- API setup: `src/shared/api/setup.ts` (`@repo/api` 초기화)
- 사용자 노출 문구 카탈로그: `src/shared/messages/ko.ts` (`MSG.도메인.행위` — 성공 toast·FE 가드 등 프론트 자체 발생 문구만. API 에러 문구는 서버 담당)
- `features/`: auth · event · today · myinfo · notification · invitation · onboarding (7개)
- `entities/`: event · notification · terms · user (4개. auth 엔티티 없음)
- tailwind: `tailwind.config.js`

## 에뮬레이터 / Dev Client

- AVD 표준명 (Android): **`moggoji-dev`** (Pixel 7 / API 35 / Windows x86_64, macOS arm64). 부팅: `pnpm -F appUser emulator` 또는 `pnpm dev:app` 후 `'a'` 키
- iOS 시뮬레이터 (macOS): `open -a Simulator` 로 부팅 후 `pnpm dev:app` → `'i'` 키. **`'i'`/`'a'` 키는 Dev Client(`.app`/`.apk`)가 시뮬레이터·에뮬레이터에 사전 설치돼 있어야** 동작 — Expo Go 가 아니라 dev build 워크플로. 첫 설치는 `pnpm -F appUser build:dev` (EAS) → `pnpm --filter appUser exec eas build:run -p ios` (또는 Android 동치) 한 줄로 가장 빠름. 상세: [docs/SETUP-GUIDE.md §7.5](./docs/SETUP-GUIDE.md)
- **Windows 한글 사용자명**: SDK 경로에 비-ASCII 문자가 포함되면 QEMU BIOS 로드 실패. ASCII junction(`C:\Android-Sdk`) 필수 — [docs/SETUP-GUIDE.md §11.11](./docs/SETUP-GUIDE.md)
- 셋업·네이밍 컨벤션·트러블슈팅: [docs/SETUP-GUIDE.md §6.4 + §6.4-1 + §11.9](./docs/SETUP-GUIDE.md)
- 네이티브 빌드는 **EAS Build 권장** (`pnpm -F appUser build:dev` 등). EAS 제한(크레딧 소진 등)이 걸렸을 때 로컬 빌드 가능:
  - **사전 조건**: `android/`·`ios/` 폴더가 없으면 `npx expo prebuild` 먼저 실행. `app.config.js` plugins 변경 시에도 prebuild 필요. `.env.local`만 변경한 경우 prebuild 불필요(Metro 재시작으로 충분)
  - **Android**: `cd appUser/android && ./gradlew assembleDebug` → `adb install app/build/outputs/apk/debug/app-debug.apk`
  - **iOS**: `cd appUser/ios && pod install` → `xcodebuild -workspace moggoji.xcworkspace -scheme moggoji -configuration Debug -sdk iphonesimulator -derivedDataPath build` 또는 Xcode에서 직접 빌드 → `xcrun simctl install booted build/Build/Products/Debug-iphonesimulator/moggoji.app`
  - 빌드 후 Metro 연결: `pnpm dev:app`
  - **Windows 사전 조건**: Windows 설정에서 **Long Path 지원 활성화** 필요 (`LongPathsEnabled = 1`). 미설정 시 pnpm `.pnpm/` 해시 경로가 CMake 250자 한도를 초과해 빌드 실패. 활성화 방법: `Win + R` → `regedit` → `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem\LongPathsEnabled` 값을 `1`로 변경 (또는 PowerShell: `Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1`) — 재부팅 필요

## mutation 패턴

**에러 표시는 전역 `MutationCache.onError`** (`shared/api/queryClient.ts`) — webAdmin 과 동일 모델([conventions.md §mutation](../.claude/knowledge/conventions.md)). 훅에서 `onError` + toast 직접 작성 **금지**(이중 표시). **에러 문구는 서버 message 그대로 — FE 폴백 없음**(API 에러 문구는 서버 담당). 서버 message 부재 시 toast 미표시(haptic 만). 훅은 `meta` 로 전역 동작을 지정한다:

| meta | 효과 |
|------|------|
| `silent: true` | 전역 표시 opt-out — 특수 비즈 분기(`onError` 자체 처리)·의도적 무표시(주석 필수) |
| `retryOnNetworkError: true` | 시스템 에러(NETWORK/5xx) 시 풀스크린 오버레이 재시도 (멱등 mutation 만) |

```typescript
// 표준 패턴 — 성공만 훅에서, 에러는 전역(서버 message 그대로). FE 에러 폴백 없음.
export const useUpdateProfile = () => {
  const queryClient = useQueryClient()
  return useMutation({
    meta: { retryOnNetworkError: true },
    mutationFn: (data: ProfileEditForm) => updateProfile(data),
    onSuccess: () => {
      haptic.success()
      useToastStore.getState().success(MSG.profile.updated)  // MSG 카탈로그: shared/messages/ko.ts
      queryClient.invalidateQueries({ queryKey: USER_CONTEXT_QUERY_KEY })
    },
  })
}

// 특수 분기 — meta.silent + onError 자체 처리 (예: useFindId 계정없음 분기, useInviteEmailVerify 가입자 리다이렉트)
return useMutation({
  meta: { silent: true },
  mutationFn: ...,
  onError: (error) => { /* biz code 분기 — 나머지는 직접 toast */ },
})
```

**예외 (useCallback handler)**: 로그인·회원가입 등 분기 로직이 복잡한 플로우는 `useCallback` + try/catch + 수동 `useState` 사용. 단순 CRUD mutation은 위 표준 패턴을 우선한다. 전역 동작 가드: `shared/api/queryClient.test.ts`.

## 서버 API 주의사항

- **PII 마스킹 해제**: USER(U) 역할은 `36002` 에러로 차단됨 → appUser 에서 PII 해제 UI 제공하지 않음
- **mobileAuth MU**: PII 해제용 SMS 인증 타입. appUser 미사용 (USER 역할 차단)
- **Weather**: `getToday` 응답 `weatherInfo`에서 공급(아이콘=`weatherCategoryCode`→`assets/images/icons/weather/{CODE}.svg`, 온도=`maxTempC`/`minTempC`). 위젯은 `features/today/ui/Weather.tsx`(today 전용). 지역명·국가는 서버 추가 예정(현재 미표시). 구 `EXPO_PUBLIC_WEATHER_API_KEY` 직접 호출 미사용
- **event-close-strategy**: 행사마감 기반 편집 게이트 스펙 승인, 서버 API 미반영. 프론트 선행 작업 없음
- **`*At` 필드명**: 비즈니스 시각 필드는 `@repo/api` 타입과 동일하게 `*At` 사용

## 새 화면 추가 체크리스트

1. `app/` 에 라우트 (Expo Router)
2. UI 는 `src/features/<domain>/ui/` 또는 `src/shared/ui/` · `src/shared/components/` (분류는 위 §shared/ui vs shared/components)
3. API 는 `@repo/api/<module>` 직접 import (`src/shared/api/` 에 래퍼 만들지 말 것)
4. 공통코드는 `@repo/common-code`
5. 검증 통과 확인
