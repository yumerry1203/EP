# appUser (moggoji/모꼬지) 개발 환경 구축 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **package.json**: Expo 55 권장 버전 고정 (eslint 9.x, jest 29.x, eslint-config-expo 55.x)

---

## 목차

1. [사전 요구사항](#1-사전-요구사항) — Node, pnpm, EAS CLI
2. [프로젝트 클론 및 의존성 설치](#2-프로젝트-클론-및-의존성-설치)
3. [패키지 연동](#3-패키지-연동-repodesign-token-repoapi-repocommon-code)
4. [환경 변수 설정](#4-환경-변수-설정)
5. [개발 서버 실행](#5-개발-서버-실행)
6. [Dev Client 설치 (Android)](#6-dev-client-설치-android) — EAS Build 기본, §6.9 로컬 Gradle 빌드 대안
7. [Dev Client 설치 (iOS)](#7-dev-client-설치-ios)
8. [개발 환경 비교 (Web / Dev Client)](#8-개발-환경-비교-web--dev-client)
9. [EAS 빌드](#9-eas-빌드)
10. [스크립트 목록](#10-스크립트-목록)
11. [자주 발생하는 에러 및 해결책](#11-자주-발생하는-에러-및-해결책)

---

## 1. 사전 요구사항

### 1.1 필수 소프트웨어

| 소프트웨어 | 버전 | 확인 명령어 |
|-----------|------|------------|
| Node.js | **22.21.1** 고정 (`engines.node`, `fe/.nvmrc`) | `node --version` |
| pnpm | >=10.0.0 <11.0.0 (`engines` 고정) | `pnpm --version` |
| Git | 최신 | `git --version` |
| Expo CLI | 자동 설치 (npx) | `npx expo --version` |
| EAS CLI | `eas.json`의 `cli.version` 이상 (현재 **>=18.4.0**) | `eas --version` |

버전 핀·CI 정합: 루트 **`fe/.nvmrc`** (`22.21.1`), **`.gitlab-ci.yml`** 는 nvm 기준.

**EAS CLI 표준 (Expo 권장)**

- **`eas-cli`는 `package.json`에 넣지 않는다.** 의존성 충돌을 피하기 위함 — [eas-cli README](https://github.com/expo/eas-cli#enforcing-eas-cli-version-for-your-project).
- 최소 버전은 **`eas.json` 최상단 `cli.version`**으로만 맞춘다.
- 로컬/CI에서는 **전역 설치**를 권장한다: `npm install -g eas-cli` (또는 `pnpm add -g eas-cli`). 이후 `pnpm build:dev` 등 스크립트가 `eas`를 호출할 수 있다.
- 전역 설치가 어렵면 일회성으로 `npx eas-cli@18 <명령>`도 가능하다(느릴 수 있음).

### 1.2 에뮬레이터/시뮬레이터 구동 도구 (선택)

EAS Build로 생성한 Dev Client APK/IPA를 **로컬 에뮬레이터/시뮬레이터에서 실행**하려면 아래가 필요하다. 실기기만 사용한다면 `adb`(Android) 또는 Expo Dev Client QR(iOS)만 있으면 충분하다.

| 소프트웨어 | 용도 | 플랫폼 |
|-----------|------|--------|
| Android Studio | 에뮬레이터 생성·실행 + `adb` + logcat / Layout Inspector / Profiler 등 GUI 도구 | Windows / macOS / Linux |
| Android command-line tools (Homebrew) | GUI 없이 SDK·에뮬레이터·`adb`만 (자동화 친화) — §6.4 경로 A | macOS (권장 빠른 경로) |
| Xcode | iOS 시뮬레이터 | macOS 전용 |

> **로컬 네이티브 빌드(`expo run:android`, `gradlew`)는 사용하지 않는다.** 모든 네이티브 빌드는 EAS Build(클라우드)로 수행한다. 로컬에서는 에뮬레이터/시뮬레이터 구동과 Dev Client 설치만 필요하다.

### 1.3 버전 확인

```bash
node --version   # v22.21.1
pnpm --version   # v10.x (10.0.0+)
eas --version    # >= 18.4.0
```

---

## 2. 프로젝트 클론 및 의존성 설치

### 2.1 프로젝트 위치

appUser는 fe pnpm workspace 아래 `fe/appUser/`에 위치합니다.

```
fe/
├── packages/design-token/        ← @repo/design-token (디자인 토큰)
├── packages/api/           ← @repo/api (API 클라이언트)
├── packages/common-code/   ← @repo/common-code (공통코드 store · hooks)
├── webAdmin/                  ← 관리자 웹 (Vite + React 19)
└── appUser/                   ← 이 프로젝트 (moggoji RN 앱)
```

### 2.2 의존성 설치

```bash
cd fe
pnpm install
```

> **참고**: fe 루트에서 `pnpm install` 시 workspace 전체(design-token, webAdmin, appUser) 의존성이 설치됩니다.

### 2.3 주요 의존성 버전 (Expo SDK 55, 정확 버전 고정)

| 패키지 | 버전 | 비고 |
|--------|------|------|
| expo | 55.0.15 | Expo SDK 55 |
| react | 19.2.5 | webAdmin과 통일 |
| react-native | 0.83.4 | New Architecture (Fabric/TurboModules) |
| expo-router | 55.0.12 | |
| nativewind | 4.2.3 | |
| tailwindcss | 3.4.19 | devDependencies |
| react-native-reanimated | 4.3.0 | Reanimated v4 (worklet 기반) |
| @tanstack/react-query | 5.90.21 | webAdmin과 통일 |
| axios | 1.17.0 | webAdmin·@repo/api와 통일 |
| zustand | 5.0.11 | webAdmin과 통일 |
| react-hook-form | 7.71.2 | webAdmin과 통일 |
| zod | 4.3.6 | webAdmin과 통일 |
| tailwind-merge | 2.6.0 | webAdmin과 통일 |
| react-native-svg | 15.15.4 | |
| @gorhom/bottom-sheet | ^5.2.14 | 네이티브 바텀 시트 (reanimated v4 기반) |
| react-native-gesture-handler | ^2.31.2 | 제스처 처리 (GestureHandlerRootView 필수) |
| react-native-is-edge-to-edge | ^1.3.1 | expo-router 55 신규 required dep |
| @shopify/flash-list | 2.3.1 | 고성능 리스트 (FlatList 대체) |
| expo-image | ~55.0.10 | 이미지 컴포넌트 (캐싱, blur hash) |
| expo-haptics | ~55.0.14 | 햅틱 피드백 |
| eslint | 9.39.4 | eslint-config-expo 55 호환 |
| jest | 29.7.0 | jest-expo 55 호환 |
| eslint-config-expo | 55.0.0 | Expo 55 권장 (버전 번호가 SDK 버전 따름) |

### 2.4 Transitive 보안 (`pnpm audit`)

appUser 소스는 **`ws`·`yaml`·`postcss`·`uuid`를 직접 import하지 않는다.** `pnpm audit`에 나오는 항목은 Expo·Metro·`@expo/cli`·`xcode` 등 **빌드·개발 도구** transitive다.

| 패키지 | 대표 경로 | 조치 (fe 루트) |
|--------|-----------|----------------|
| `yaml` | `expo` → `metro-config` | `pnpm.overrides` `>=2.8.3` |
| `postcss` | `expo` → `@expo/metro-config` | `pnpm.overrides` `>=8.5.10` |
| `ws` (8.x) | `expo` → `@expo/cli` | `pnpm.overrides` `ws@>=8.0.0 <8.20.1` → `>=8.20.1` |
| `uuid@7` | `expo` → `xcode@3.0.1` | **override 보류** (패치 `>=11.1.1` major) — Expo/`xcode` upstream 대기 |

```bash
cd fe
pnpm audit
pnpm why uuid    # expo → xcode 경로 확인
```

override·`@expo/cli` patch·운영 절차: [`.claude/knowledge/monorepo.md`](../../.claude/knowledge/monorepo.md) §pnpm 의존성 보안 · [fe/README.md §의존성 보안](../../README.md).

---

## 3. 패키지 연동 (@repo/design-token, @repo/api, @repo/common-code)

design-token · api · common-code 는 `fe/packages/`에 있으며, **pnpm workspace**로 연동됩니다.

### 3.1 구조

```
fe/
├── packages/design-token/        ← @repo/design-token (디자인 토큰)
├── packages/api/           ← @repo/api (API 클라이언트)
├── packages/common-code/   ← @repo/common-code (공통코드 store · hooks, webAdmin/appUser 공유)
├── appUser/
│   └── package.json     # "@repo/design-token": "workspace:*", "@repo/api": "workspace:*", "@repo/common-code": "workspace:*"
└── pnpm-workspace.yaml
```

### 3.2 모듈 해석 방식

| 패키지 | TypeScript | Metro |
|--------|-----------|-------|
| `@repo/design-token` | tsconfig paths | babel alias |
| `@repo/api` | tsconfig paths (`@repo/api/*` → modules) | babel wildcard regex (`^@repo/api/(.+)`) |
| `@repo/common-code` | tsconfig paths | babel alias (`@repo/api`보다 먼저) |
| `@repo/icons` | tsconfig paths | babel wildcard |

**정본**: `appUser/tsconfig.json` paths · `babel.config.js` alias · `metro.config.js` (`unstable_enableSymlinks` + `unstable_enablePackageExports`). Metro pnpm symlink 이슈 시 babel alias가 fallback — 상세: [knowledge/monorepo.md](../../.claude/knowledge/monorepo.md) · [fe/README.md](../../README.md).

> ⚠️ `@repo/api` root alias는 `^@repo/api$` exact match 필수 — `^@repo/api(/.*|)$` 는 subpath를 `src/auth`(없음)로 잘못 해석.

### 3.3 연동 확인

```bash
cd fe
pnpm type-check
```

타입 에러 없이 통과되면 연동이 정상입니다.

---

## 4. 환경 변수 설정

### 4.1 로컬 개발 (Metro)

`app.config.js`의 `extra` 필드 기본값이 사용됩니다. 로컬에서 API URL을 바꾸려면 `fe/appUser/.env.local`을 생성합니다:

```bash
# fe/appUser/.env.local (gitignore 처리됨)
API_BASE_URL=http://192.168.x.x:3001   # 모바일 기기에서 로컬 mock 서버 접근
```

API 선개발이 필요한 화면은 `src/features/*/*.mock.ts`(feature 루트 flat) 로컬 Mock 데이터 사용 — 현재는 전 화면 API 연동 완료로 `src/`에 잔존 `*.mock.ts` 없음. `.env.local` 변경 후 **Metro 재시작** 필수.

### 4.2 EAS 빌드별 환경 변수

`eas.json`에 빌드 프로파일별 환경 변수가 정의되어 있습니다:

| 프로파일 | API_BASE_URL | SYSTEM_CODE |
|---------|-------------|-------------|
| development | `https://eventflow-gw-dev.fingate.kr` | MOGGOJI |
| preview | `https://eventflow-gw.fingate.kr` | MOGGOJI |
| production | `https://eventflow-gw.fingate.kr` | MOGGOJI |

### 4.3 환경 변수 접근 방법

코드에서는 `expo-constants`로 접근합니다:

```ts
import Constants from 'expo-constants'

const apiBaseUrl = Constants.expoConfig?.extra?.API_BASE_URL
```

### 4.4 APP_PLATFORM (API Gateway 경로 분기)

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `EXPO_PUBLIC_APP_PLATFORM` | `app` | Gateway **`clientType`**: `/app/v1/*` vs `/web/v1/*`. **`web`** 이면 webAdmin과 같은 로그인 분기(temp/access만, Step 3~5 전용 화면 없음). |

- **`app.config.js`** `extra.APP_PLATFORM`의 기본값 `'app'`이 env 없을 때 fallback
- `app.config.js`에서 `EXPO_PUBLIC_APP_PLATFORM` → `extra.APP_PLATFORM` → `app` 순으로 적용
- **Expo로 브라우저에 띄웠는지 / 실제 기기인지**는 `APP_PLATFORM`이 아니라 **`Platform.OS`** 및 `src/core/deviceId.ts`(`expo-application`, `expo-crypto`)로 처리한다. 상세는 [ARCHITECTURE.md](./ARCHITECTURE.md) §8.3 을 참고한다.

### 4.5 주의 사항

- **Expo SDK 49+는 `.env` / `.env.local`을 자동 로드** 한다 — `app.config.js`가 실행되기 전에 `process.env.*`에 값이 주입됨
- `.env.local`의 `EXPO_PUBLIC_*`, `API_BASE_URL` 등은 `app.config.js`의 `extra`로 주입됨
- `EXPO_PUBLIC_` 접두사 변수는 Metro JS 번들에 노출됨 — API 키·시크릿 사용 금지
- 실제 API 연동 전까지는 로컬 Mock 데이터(`src/features/*/*.mock.ts`) 사용 (현재는 전 화면 연동 완료로 잔존 없음)

---

## 5. 개발 서버 실행

### 5.1 Metro 번들러 시작

```bash
cd fe/appUser
pnpm start
# 또는
pnpm exec expo start
```

실행 후 터미널에 QR 코드와 단축키 목록이 표시됩니다:

```
› Metro waiting on exp://192.168.x.x:8081
› Scan the QR code above to open in the dev client

› Press a │ open Android
› Press i │ open iOS simulator
› Press w │ open web
```

### 5.2 웹 브라우저에서 확인

UI 마크업·스타일 작업을 빠르게 확인할 때 웹으로 띄울 수 있다:

```bash
cd fe/appUser
pnpm exec expo start --web   # appUser package.json 에 web 스크립트는 없음 — expo 직접 호출
```

> 웹 모드는 `react-native-web` 기반으로 동작한다. 네이티브 전용 모듈(SecureStore, Haptics 등)은 동작하지 않으므로 **UI/스타일 확인용**으로만 사용한다.

### 5.3 Dev Client로 실기기/에뮬레이터 연결

Dev Client 앱을 설치한 기기/에뮬레이터에서 자동으로 Metro에 연결된다. §6, §7 참고.

### 5.4 캐시 초기화 실행

Metro 캐시 문제가 의심될 때:

```bash
npx expo start --clear
```

---

## 6. Dev Client 설치 (Android)

> **네이티브 빌드는 EAS Build(클라우드)가 기본이다.** EAS 크레딧 소진 등 제한이 걸린 경우 §6.8의 로컬 빌드를 대안으로 사용할 수 있다.

### 6.1 사전 준비: EAS 로그인 및 프로젝트 연결

처음 EAS를 사용하는 경우:

```bash
# 1. EAS CLI 전역 설치 (1회)
npm install -g eas-cli

# 2. Expo 계정 로그인 (expo.dev 계정 필요)
eas login

# 3. 프로젝트 연결 확인 (fe/appUser 에서)
cd fe/appUser
eas project:info
# → Owner: fingate-platform, Slug: moggoji 가 표시되면 정상
```

> 이미 `app.config.js`에 `eas.projectId`가 설정되어 있으므로 `eas project:init`은 불필요하다.

### 6.2 EAS Build로 Dev Client APK 생성

```bash
cd fe/appUser

# 에뮬레이터용 (기본 — Android APK + iOS 시뮬레이터 .app)
pnpm build:dev
# = eas build --profile development

# 실기기용 (Android APK + iOS IPA)
pnpm build:dev:device
# = eas build --profile development:device

# Android만 빌드하려면 --platform 추가
pnpm build:dev -- --platform android
```

빌드 시작 후 터미널에 **EAS Build URL**이 표시된다. 클라우드에서 빌드되므로 로컬 PC를 꺼도 무방하다.

### 6.3 APK 다운로드 방법

빌드 완료 후 APK를 받는 3가지 방법:

**방법 1: 터미널 링크** (가장 간단)
빌드 완료 시 터미널에 다운로드 URL이 출력된다:
```
Build finished.
🤖 Android app:
https://expo.dev/artifacts/eas/XXXXXXXX.apk
```
이 URL을 브라우저에 붙여넣으면 APK 다운로드.

**방법 2: EAS Dashboard** (팀 공유용)
1. [expo.dev](https://expo.dev) 로그인
2. 좌측 메뉴 **Builds** 클릭
3. 해당 빌드 행의 **⋮** (점 세 개) → **Download build** 클릭
4. 또는 빌드 상세 페이지 → **Download** 버튼

**방법 3: CLI** (스크립팅)
```bash
# 최근 빌드 목록 확인
eas build:list --platform android --status finished

# 특정 빌드 URL 확인
eas build:view <빌드ID>
```

### 6.4 에뮬레이터 생성·실행 (요약)

| 경로 | 대상 | 핵심 |
|------|------|------|
| **A: Homebrew CLI** | macOS Apple Silicon | `brew install --cask android-commandlinetools` + `openjdk@17` → `sdkmanager` → `avdmanager create avd -n moggoji-dev` |
| **B: Android Studio GUI** | Windows / Intel / GUI 도구 필요 | Device Manager → Pixel 7 / API 35 / Google APIs → AVD 이름 `moggoji-dev` |

**팀 표준 AVD**: `moggoji-dev` (Pixel 7 · API 35 · Google APIs · arm64-v8a/x86_64). 다른 이름 사용 시 `export EXPO_ANDROID_AVD_NAME=<이름>`.

**부팅**: `pnpm -F appUser emulator` 또는 `emulator -avd moggoji-dev` → `adb devices`로 `device` 확인.

상세 CLI/GUI 단계별 명령·환경변수(ANDROID_HOME·JAVA_HOME)·Hyper-V/WHPX: [Android Studio 공식 문서](https://developer.android.com/studio/run/emulator) · [Expo Android 개발](https://docs.expo.dev/workflow/android-studio-emulator/). §6.8 권장 스펙 표 참고.

### 6.5 에뮬레이터에 APK 설치

에뮬레이터가 실행된 상태에서:

```bash
# APK 파일 경로로 설치
adb install ~/Downloads/moggoji-dev.apk

# 성공 시 출력:
# Performing Streamed Install
# Success
```

또는 **드래그 앤 드롭**: 탐색기에서 APK 파일을 에뮬레이터 화면 위에 끌어다 놓으면 자동 설치.

설치 후 에뮬레이터 앱 서랍에서 **moggoji** 앱 아이콘이 보이면 성공.

### 6.6 실기기에 설치

**Android 실기기 설정:**
1. **개발자 옵션 활성화**: 설정 → 휴대전화 정보 → 소프트웨어 정보 → **빌드번호 7회 연타**
2. **USB 디버깅**: 설정 → 개발자 옵션 → **USB 디버깅** 활성화
3. USB 케이블로 PC에 연결 → "USB 디버깅을 허용하시겠습니까?" **확인**
4. 연결 확인:
   ```bash
   adb devices
   # XXXXXXXX    device    ← 정상 연결
   ```
5. APK 설치:
   ```bash
   adb install ~/Downloads/moggoji-dev.apk
   ```

> USB 없이 설치하려면: APK 다운로드 URL을 기기 브라우저에서 직접 열어 다운로드 → 설치.
> (설정 → "알 수 없는 소스에서 설치 허용" 필요)

### 6.7 팀 공유 워크플로우

Dev Client APK는 **1명이 1회 빌드 → 팀원에게 APK 공유**하면 된다. 네이티브 코드 변경이 없는 한 재빌드 불필요.

```
1. 리드 1명이 빌드:  pnpm build:dev:device -- --platform android
2. APK URL 공유:     EAS Dashboard 또는 터미널 URL → Slack/이메일
3. 각자 설치:        adb install / 에뮬레이터 드래그&드롭 / 기기에서 직접 다운로드
4. 일상 개발:        pnpm start → Dev Client 앱에서 Metro 자동 연결
```

> **재빌드가 필요한 경우**: `package.json`에 네이티브 모듈을 추가/업데이트했을 때만.
> JS/TS 코드 변경은 Metro 핫 리로드로 즉시 반영되므로 APK 재설치 불필요.

### 6.8 에뮬레이터 권장 설정

| 항목 | 권장값 | 근거 |
|------|--------|------|
| Device | Pixel 7 / Pixel 8 | Google 표준 reference 기기, EAS Build · Expo CI 가 동일 디바이스 프로필로 검증 |
| System Image | API 35 (Android 15) — Google APIs | **Expo SDK 55 의 `compileSdkVersion` / `targetSdkVersion` 디폴트가 35**. dev 환경은 target 과 일치시키는 게 일반적. SDK 56 으로 업그레이드 시 API 36 으로 동반 갱신 |
| ABI | arm64-v8a (Apple Silicon) / x86_64 (Intel·Windows) | 호스트 CPU 일치. mismatch 시 에뮬레이터 매우 느려지거나 부팅 실패 |
| RAM | 2048 MB | 표준값. 무거운 화면 테스트 시 4096 MB 까지 |
| VM Heap | 512 MB | 표준값 |
| Internal Storage | 4096 MB | Dev Client APK 247 MB + JS 번들 캐시 + 사진/파일 테스트 여유분 |

> **Hyper-V / WHPX**: Windows에서 Intel HAXM 대신 **Windows Hypervisor Platform (WHPX)** 사용 권장. **설정 → Windows 기능 → Windows 하이퍼바이저 플랫폼** 활성화.

> **minSdkVersion 은 별개**: 앱이 실제 동작하는 최소 OS 버전 (`android.minSdkVersion`) 은 Expo SDK 55 에서 24 (Android 7) 다. 이건 production 빌드가 다양한 사용자 기기를 커버하기 위한 값이고, 위 권장 dev 환경(API 35)과 무관하다.

### 6.9 로컬 Gradle 빌드 (EAS 크레딧 소진 시 대안)

EAS Build 크레딧이 소진되거나 오프라인 환경에서 빌드가 필요할 때 로컬 Gradle 빌드를 사용한다.

#### Windows 사전 조건: Long Path 활성화

pnpm `.pnpm/` 해시 경로가 CMake 250자 한도를 초과하므로, Windows Long Path 지원을 먼저 활성화해야 한다.

```powershell
# PowerShell (관리자 권한으로 실행)
Set-ItemProperty -Path 'HKLM:\SYSTEM\CurrentControlSet\Control\FileSystem' -Name 'LongPathsEnabled' -Value 1
```

또는 레지스트리 편집기: `HKLM\SYSTEM\CurrentControlSet\Control\FileSystem` → `LongPathsEnabled` → `1` → **재부팅**.

#### 빌드 플로우

```bash
# 1. prebuild — android/ 폴더 생성 (처음이거나 app.config.js 변경 시만)
cd fe/appUser
npx expo prebuild --platform android

# 2. Gradle 빌드
cd android
./gradlew assembleDebug          # macOS/Linux
# gradlew.bat assembleDebug      # Windows

# 3. 에뮬레이터/기기에 설치
adb install app/build/outputs/apk/debug/app-debug.apk

# 4. Metro 연결
cd ../..   # fe/ 루트
pnpm dev:app
```

#### prebuild 실행 기준

| 상황 | prebuild 필요 여부 |
|------|-------------------|
| 처음 로컬 빌드 (`android/` 폴더 없음) | 필요 |
| `app.config.js` plugins 변경 | 필요 |
| 네이티브 모듈 추가/업데이트 | 필요 |
| JS/TS 코드만 변경 | 불필요 (Metro 재시작) |
| `.env.local` 변경 | 불필요 (Metro 재시작) |

> **Windows prebuild segfault**: Node 22에서 segfault 발생 시 `patches/@expo__cli@55.0.24.patch`가 적용됐는지 확인 (`pnpm install`로 자동 적용됨). 미적용 환경에서는 §11.10 참고.

---

## 7. Dev Client 설치 (iOS)

> **시뮬레이터는 macOS 전용**. Windows/Linux 개발자도 EAS Build → 실기기 QR 설치는 가능하다.

### 7.1 사전 준비: Xcode 설치 (macOS)

**1단계: Xcode 설치**
1. Mac App Store에서 **Xcode** 검색 → 설치 (15.0 이상, 용량 ~12GB)
2. 설치 완료 후 **최초 1회 실행** → "Install Additional Components?" → **Install** 클릭
3. 라이선스 동의 프롬프트가 나오면 동의

**2단계: Command Line Tools 확인**
```bash
xcode-select --install
# 이미 설치되어 있으면 "already installed" 메시지 → 정상

# 설치 경로 확인
xcode-select -p
# /Applications/Xcode.app/Contents/Developer ← 정상
```

**3단계: iOS Simulator Runtime 확인**
```bash
# 설치된 시뮬레이터 런타임 목록
xcrun simctl list runtimes
# iOS 17.x 또는 iOS 18.x가 보이면 정상
# 없으면: Xcode → Settings → Platforms → + 버튼 → iOS 다운로드
```

> **Windows/Linux 개발자**: Xcode·시뮬레이터 없이도 개발 가능하다. EAS Build로 IPA 생성 → iPhone에 QR 설치 → Metro 연결. §7.5 참고.

### 7.2 iOS 시뮬레이터 생성·실행

**방법 1: Xcode GUI** (처음 추천)
1. Xcode 실행
2. 상단 메뉴 **Xcode → Open Developer Tool → Simulator**
3. Simulator 앱이 열리면 상단 메뉴 **File → Open Simulator** → 원하는 기기 선택
   - 없으면: **File → New Simulator** → Name: `iPhone 15 Pro`, Device Type: `iPhone 15 Pro`, OS Version: 최신 선택 → **Create**
4. 시뮬레이터 부팅 완료까지 대기 (홈 화면이 보이면 준비 완료)

**방법 2: 터미널**
```bash
# 사용 가능한 시뮬레이터 목록 확인
xcrun simctl list devices available
# == Devices ==
# -- iOS 18.0 --
#     iPhone 15 Pro (XXXXXXXX-XXXX-...) (Shutdown)

# 시뮬레이터 부팅
xcrun simctl boot "iPhone 15 Pro"

# Simulator GUI 열기
open -a Simulator

# 부팅 확인
xcrun simctl list devices booted
# iPhone 15 Pro (XXXXXXXX) (Booted) ← 정상
```

### 7.3 EAS Build로 Dev Client 생성

iOS는 **시뮬레이터용**과 **실기기용** 빌드 산출물이 다르다:

| 프로파일 | 산출물 | 대상 |
|---------|--------|------|
| `development` | `.tar.gz` (`.app` 아카이브) | iOS 시뮬레이터 전용 |
| `development:device` | `.ipa` | iPhone/iPad 실기기 전용 |

```bash
cd fe/appUser

# 시뮬레이터용 (macOS에서만 사용 가능)
pnpm build:dev -- --platform ios
# = eas build --profile development --platform ios

# 실기기용 (모든 OS에서 빌드 가능, iPhone에 설치)
pnpm build:dev:device -- --platform ios
# = eas build --profile development:device --platform ios
```

> `--platform ios`를 생략하면 Android + iOS 동시 빌드. 한쪽만 필요하면 `--platform` 명시.

### 7.4 빌드 산출물 다운로드 방법

Android §6.3과 동일한 3가지 방법:

**방법 1: 터미널 링크** (가장 간단)
빌드 완료 시 터미널에 URL이 출력된다:
```
Build finished.
🍎 iOS app:
https://expo.dev/artifacts/eas/XXXXXXXX.tar.gz   ← 시뮬레이터용
https://expo.dev/artifacts/eas/XXXXXXXX.ipa       ← 실기기용
```

**방법 2: EAS Dashboard** (팀 공유용)
1. [expo.dev](https://expo.dev) 로그인
2. 좌측 메뉴 **Builds** → 해당 빌드 → **Download** 또는 **Install**

**방법 3: CLI**
```bash
eas build:list --platform ios --status finished
```

### 7.5 시뮬레이터에 설치

아래 방법으로 Dev Client 를 시뮬레이터에 설치한다 (방법 0 은 부팅된 시뮬레이터가 없으면 자동으로 띄움).

**방법 0: `eas build:run` (가장 권장)**

EAS CLI 가 다운로드·압축 해제·시뮬레이터 설치·실행을 한 번에 처리한다. `eas build --profile development` 가 끝난 직후, 별도 다운로드 없이 바로:

```bash
# 가장 최근 finished iOS 빌드 자동 선택 (대화형 선택지 제공)
pnpm --filter appUser exec eas build:run -p ios

# 또는 빌드 ID 직접 지정 (eas build:list 또는 빌드 출력 URL 끝의 UUID)
pnpm --filter appUser exec eas build:run -p ios --id <buildId>
```

부팅된 시뮬레이터가 없으면 자동으로 시뮬레이터를 띄우고, 설치 후 앱까지 실행한다. 이후 `pnpm dev:app` → `i` 만 누르면 Metro 가 dev client 에 붙는다.

**방법 1: 드래그 앤 드롭**
1. 다운로드된 `.tar.gz` 파일을 **더블 클릭**하여 압축 해제 → `moggoji.app` 폴더 생성
2. `moggoji.app` 폴더를 **실행 중인 시뮬레이터 화면 위에 드래그 앤 드롭**
3. 시뮬레이터 홈 화면에 **moggoji** 아이콘이 나타나면 성공

**방법 2: 터미널**
```bash
# 1. 압축 해제
cd ~/Downloads
tar -xzf moggoji-dev.tar.gz
# → moggoji.app 폴더 생성

# 2. 시뮬레이터에 설치
xcrun simctl install booted ./moggoji.app

# 3. 설치 확인 (앱 목록에서 번들 ID 검색)
xcrun simctl listapps booted | grep kr.co.moggoji
```

> **주의**: `.tar.gz` 파일을 직접 드래그하면 안 된다. **압축 해제 후** `.app` 폴더를 드래그해야 한다.

### 7.6 실기기에 설치

#### 사전 조건: UDID 등록

iOS 실기기에 Dev Client를 설치하려면 Apple Developer 계정에 **기기 UDID가 등록**되어 있어야 한다. EAS가 이 과정을 자동화한다:

**첫 빌드 시 (본인 기기)**
```bash
pnpm build:dev:device -- --platform ios
# → "Register new Apple Devices?" 프롬프트 → Yes
# → 브라우저에서 기기 등록 링크가 열림
# → iPhone에서 해당 링크 접속 → 프로필 다운로드·설치 → UDID 자동 등록
# → 빌드 계속 진행
```

**새 기기 UDID만 먼저 등록하고 싶을 때 (재빌드 전)**

expo.dev에 고정된 “기기 등록 메뉴”보다 **EAS CLI**가 표준이다. 모노레포에서는 루트에서도 호출 가능하다:

```bash
# fe 리포지토리 루트
pnpm -F appUser device:create

# 또는 appUser 디렉터리
cd appUser && pnpm device:create
```

위 명령은 `eas device:create`와 동일하며, **Website / QR 옵션**으로 iPhone Safari에서 프로필을 받아 UDID가 수집된다. 이후 **반드시 `pnpm build:dev:device -- --platform ios`로 재빌드**(또는 팀 플로우에 맞는 iOS 재빌드)해야 새 기기에서 ipa를 설치할 수 있다.

**새 팀원 기기 추가 (등록 후 재빌드 포함)**

```bash
# 1. 위 device:create 로 등록 URL 생성 → 팀원이 iPhone Safari에서 열기 → 프로필 설치

# 2. UDID 반영 후 재빌드 (새 Provisioning Profile 필요)
pnpm build:dev:device -- --platform ios
```

#### 회사 Apple Developer 프로그램 · 개인 iPhone · Apple ID

- **법인 등 Apple Developer Program이 이미 회사에 가입되어 있어도**, `eas device:create`·빌드 시 Apple에 로그인하는 **그 Apple ID**가 해당 **Developer 팀 멤버**(Developer / App Manager 등)로 초대된 계정이어야 한다. 개인 이름으로 **`$99`를 따로 낼 필요 없이**, 팀에 초대만 되어 있으면 된다.
- **단말기는 회사 소유일 필요 없다.** 개인 소유 아이폰이어도, UDID만 팀에 등록되어 있고 해당 UDID가 포함된 프로파일로 빌드된 **ipa**면 설치·실행 가능하다.
- 반대로, **로그인한 Apple ID가 어떠한 Developer 팀에도 속해 있지 않으면**(무료 Apple ID만 있는 상태) 포털 접근 단계에서 `You are not registered as an Apple Developer` 같은 메시지로 실패한다. 이 경우 회사 **`Account Holder`/`Admin`에게 팀 초대를 요청**하거나, 사내 규칙대로 디바이스 등록만 담당자에게 UDID 제공을 받는 방식으로 진행한다.
- 회사에서는 **별도 빌드 전용 Apple ID**만 포털에 두고 사람을 초대하지 않을 수 있다. 그때는 본인이 `device:create`를 돌리지 않고 담당자 워크플로우를 따른다.

#### 설치 절차

빌드 완료 후:

1. **EAS Dashboard**에서 해당 빌드 상세 페이지 열기
2. **Install** 버튼 클릭 → QR 코드 표시
3. **iPhone 카메라**로 QR 코드 스캔
4. Safari가 열리면 **"moggoji를 설치하시겠습니까?"** → **설치**
5. 홈 화면에 moggoji 아이콘이 나타남
6. 첫 실행 시 "신뢰할 수 없는 개발자" 경고가 뜰 수 있음:
   - **설정 → 일반 → VPN 및 기기 관리** → 개발자 앱 → **신뢰** 클릭

또는 **설치 링크**를 iPhone Safari에서 직접 열어도 된다 (QR 스캔과 동일한 효과).

> **USB 케이블은 불필요하다.** iOS Ad Hoc 배포는 네트워크로 설치되므로 Mac에 연결할 필요 없음.

### 7.7 팀 공유 워크플로우 (iOS)

```
1. 리드 1명이 빌드:      pnpm build:dev:device -- --platform ios
2. EAS Dashboard URL 공유: Slack/이메일로 빌드 페이지 링크 전달
3. 각자 설치:
   ├─ iPhone에서 빌드 페이지 접속 → Install → QR 스캔 또는 직접 설치
   └─ 시뮬레이터: .tar.gz 다운로드 → 압축 해제 → .app 드래그&드롭
4. 일상 개발:            pnpm start → Dev Client 앱에서 Metro 자동 연결
```

> **재빌드가 필요한 경우**: (1) `package.json`에 네이티브 모듈 추가/업데이트, (2) 새 팀원 iPhone UDID 등록 후.
> JS/TS 코드 변경은 Metro 핫 리로드로 즉시 반영되므로 재설치 불필요.

### 7.8 Android vs iOS 비교

| 항목 | Android | iOS |
|------|---------|-----|
| 시뮬레이터 도구 | Android Studio AVD | Xcode Simulator |
| 시뮬레이터 OS | Windows / macOS / Linux | **macOS 전용** |
| 빌드 산출물 (시뮬레이터) | `.apk` | `.tar.gz` (`.app` 아카이브) |
| 빌드 산출물 (실기기) | `.apk` (동일) | `.ipa` |
| 시뮬레이터 설치 | `adb install` 또는 드래그&드롭 | `xcrun simctl install` 또는 드래그&드롭 |
| 실기기 설치 | `adb install` (USB) 또는 직접 다운로드 | QR 스캔 (네트워크, USB 불필요) |
| 기기별 사전 등록 | **통상 불필요** (링크/APK 받아 설치) | **Apple 팀 디바이스 목록에 UDID 등록 필요** (`eas device:create` 등) |
| 서명·배포 규약 | 디버그·릴리스 키·Play 정책 (내부 배포 APK는 주로 직접 설치) | Ad Hoc/내부 배포 ipa는 등록 디바이스 + 프로비저닝 프로파일 |
| 재빌드 조건 | 네이티브 모듈 변경 시 | 네이티브 모듈 변경 또는 새 기기 UDID 추가 후 |

>**형식만 보면** 실기기는 대략 **Android → APK**, **iOS → IPA** 차이가 맞다. 다만 **iOS만** Apple Developer 팀 단위로 **등록 디바이스 허용 목록**과 **코드 서명 프로파일**이 묶이므로, “apk만 받아 설치”하는 안드와 달리 **UDID 단계와 재빌드**가 자주 따라온다. Android도 Play 스토어 **내부 테스트 트랙** 등으로 나누면 접근 통제 방식은 달라질 수 있으나, **이 문서의 EAS 개발/Dev Client APK를 링크로 까는 플로우**는 회사 프로그램·기기 허드리스트 같은 **형태가 iOS보다 단순**한 편이다.

---

## 8. 개발 환경 비교 (Web / Dev Client)

### 8.1 비교표

| 항목 | Web (`pnpm exec expo start --web`) | Dev Client (EAS Build) |
|------|-------------------|------------------------|
| 설치 | 불필요 (브라우저) | EAS Build → APK/IPA 설치 |
| 네이티브 모듈 | react-native-web 기반 (제한적) | 커스텀 네이티브 모듈 포함 |
| 폰트 | 시스템 폰트 (Pretendard 미임베드) | expo-font Config Plugin으로 자동 임베드 |
| SecureStore / Haptics | 미지원 | 완전 지원 |
| 용도 | **UI/마크업 확인용** | 실제 앱과 동일한 환경 |

> **Expo Go는 사용하지 않는다.** 커스텀 네이티브 모듈 포함·폰트 임베드를 위해 Dev Client만 사용한다.

### 8.2 폰트 주의

Pretendard 폰트는 `app.config.js` plugins의 expo-font Config Plugin으로 네이티브 빌드(EAS Build)에 임베드된다. 웹 모드에서는 시스템 폰트가 사용된다.

> **`useFonts` 훅 사용 금지** — SplashScreen 게이트는 auth init만 담당합니다. 폰트 로딩은 expo-font Config Plugin이 네이티브 빌드에서 처리합니다.

### 8.3 개발 단계별 권장

| 단계 | 권장 방법 |
|------|----------|
| UI 마크업 / 스타일 확인 | Web (`pnpm exec expo start --web`) |
| 네이티브 기능 포함 개발 | Dev Client |
| QA / 스테이징 | Preview 빌드 |
| 배포 | Production 빌드 |

### 8.4 일상 개발 워크플로우

두 가지 빌드 방식을 상황에 따라 선택한다.

#### A. EAS Build (클라우드) — 기본

```
1. EAS Build (1회 또는 네이티브 변경 시)
   ├─ pnpm build:dev          # 에뮬레이터용 Dev Client APK
   ├─ pnpm build:dev:device   # 실기기용 Dev Client APK
   └─ 빌드 결과물을 기기/에뮬레이터에 설치 (§6.3~6.5)

2. 일상 개발 (매일)
   ├─ pnpm dev:app            # Metro 번들러 시작
   ├─ Dev Client 앱 열기      # 자동으로 Metro에 연결
   └─ JS/TS 코드 수정 → 즉시 핫 리로드 반영

3. 네이티브 코드 변경 시만 재빌드
   └─ package.json에 네이티브 모듈 추가/업데이트 → EAS Build 재실행
```

#### B. 로컬 빌드 (Gradle) — EAS 크레딧 소진 시

상세(Long Path · prebuild 기준 · Gradle/xcodebuild 명령): [§6.9](#69-로컬-gradle-빌드-eas-크레딧-소진-시-대안).

---

## 9. EAS 빌드

> **정본**: [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) · [knowledge/expo.md](../../.claude/knowledge/expo.md). 명령은 `fe/appUser`에서 실행 (`eas.json` 위치).

| 프로파일 | 용도 | 대표 명령 |
|----------|------|----------|
| development | Dev Client (에뮬레이터/실기기) | `pnpm build:dev` · `pnpm build:dev:device` |
| preview | QA/스테이징 | `pnpm build:preview` |
| production | 스토어 배포 | `pnpm build:prod` |
| OTA (JS만) | eas update | [BUILD-AND-DEPLOY §OTA](./BUILD-AND-DEPLOY.md) |

**첫 빌드 프롬프트**(Keystore·Apple team·UDID): §9.1 상세는 Expo [EAS Build docs](https://docs.expo.dev/build/introduction/). eas.json cli.version ≥18.4.0 — eas-cli는 package.json 미포함(§1.1).

---

## 10. 스크립트 목록

### 개발 서버

| 명령어 (appUser/) | fe 루트 | 설명 |
|---------|---------|------|
| `pnpm start` | `pnpm dev:app` | Expo Metro 번들러 시작 |
| `pnpm start:clear` | `pnpm dev:app:clear` | Metro 캐시 초기화 후 시작 |
| `pnpm exec expo start --web` | — | 웹 브라우저에서 UI 확인 (전용 `web` 스크립트 없음) |

### EAS 클라우드 빌드

| 명령어 (appUser/) | fe 루트 | 설명 |
|---------|---------|------|
| `pnpm build:dev` | `pnpm -F appUser build:dev` | EAS Development 빌드 (iOS 시뮬레이터) |
| `pnpm build:dev:device` | `pnpm -F appUser build:dev:device` | EAS Development 빌드 (실기기) |
| `pnpm build:preview` | `pnpm -F appUser build:preview` | EAS Preview 빌드 (내부 QA) |
| `pnpm build:prod` | `pnpm build:app:prod` | EAS Production 빌드 (스토어 제출) |
| `pnpm device:create` | `pnpm -F appUser device:create` | iOS 실기기 UDID 등록용 (`eas device:create`) |
| `pnpm update` | `pnpm -F appUser update` | EAS OTA 업데이트 (JS 변경만) |

### 검증

| 명령어 (appUser/) | fe 루트 | 설명 |
|---------|---------|------|
| `pnpm type-check` | `pnpm -F appUser type-check` | TypeScript 타입 검사 (`tsc --noEmit`) |
| `pnpm lint` | `pnpm -F appUser lint` | ESLint 검사 |
| `pnpm lint:fix` | `pnpm -F appUser lint:fix` | ESLint 자동 수정 |
| `pnpm test` | — | Jest 단위 테스트 (`jest`, 1회 실행) |
| `pnpm test:run` | `pnpm test:app` | Jest 단위 테스트 (CI용, `jest --runInBand`) |

---

## 11. 자주 발생하는 에러 및 해결책

### 11.1 `eas device:create` — `You are not registered as an Apple Developer`

**증상**: Apple ID 로그인·2FA까지 통과했는데, 곧바로 `Authentication with Apple Developer Portal failed` / `You are not registered as an Apple Developer` 가 뜸.

**원인**: 해당 Apple ID가 **유료 Apple Developer Program에 가입된 팀 멤버**로 인식되지 않음. (무료 Apple ID만 있거나, 회사 프로그램에 본인 ID가 초대되어 있지 않은 경우.)

**해결**:

1. [developer.apple.com](https://developer.apple.com/account) 에 로그인해 **내가 속한 팀**(법인 프로그램)이 보이는지 확인한다.
2. 없으면 회사 계정 **`Account Holder` / `Admin`** 에게 **본인 Apple ID를 팀에 초대**해 달라고 요청한다. (역할은 팀 정책에 따름.)
3. 사내에서는 빌드·인증서 전용 계정만 쓰도록 한 경우가 있다. 그럴 땐 `device:create`를 직접 돌리지 않고 담당자에게 UDID 등록을 요청한다.

---

### 11.2 Dev Client 연결 실패 (Metro)

**증상**: Dev Client 앱에서 Metro 번들러에 연결되지 않음

**원인 및 해결**:

1. PC와 기기가 다른 네트워크에 있는 경우 → 같은 Wi-Fi로 변경
2. 방화벽이 8081 포트 차단 → Windows: `node.exe` 허용 또는 8081 포트 인바운드 허용
3. 기업 네트워크 등 mDNS 차단 환경 → `npx expo start --tunnel`

---

### 11.3 의존성 충돌 (ERESOLVE)

**증상**: `pnpm install` 시 peer dependency 충돌로 설치 실패

**해결**:
- fe 루트에서 `pnpm install` 실행. appUser는 workspace 패키지로 관리됩니다.
- 개별 패키지에서 `pnpm add` 시 `--filter appUser` 사용 권장.

---

### 11.4 design-token 경로 오류

**증상**: `Cannot find module '@repo/design-token'` 또는 타입 에러

**확인 순서**:

1. `fe/packages/design-token/` 디렉터리 존재 확인:
   ```bash
   ls fe/packages/design-token/src
   ```

2. `fe/pnpm-workspace.yaml`에 `packages/design-token` 포함 여부 확인

3. `fe/appUser/package.json`에 `"@repo/design-token": "workspace:*"` 확인

4. `tsconfig.json` paths 확인:
   ```json
   "@repo/design-token": ["../packages/design-token/src"]
   ```

5. `babel.config.js` alias 확인:
   ```js
   '@repo/design-token': '../packages/design-token/src'
   ```

6. Metro 캐시 초기화:
   ```bash
   pnpm exec expo start --clear
   ```

---

### 11.5 Metro 번들러 캐시 문제

**증상**: 코드 변경이 반영되지 않거나 예상치 못한 에러 발생

**해결**:

```bash
# Metro 캐시 초기화 후 재시작
npx expo start --clear
```

```bash
# Metro 캐시까지 초기화할 경우
pnpm start -- --reset-cache
```

---

### 11.6 NativeWind 스타일 미적용

**증상**: `className` props를 전달했으나 스타일이 적용되지 않음

**원인 및 해결**:

1. `global.css` import 누락 확인 (`app/_layout.tsx`):
   ```tsx
   import '../global.css'
   ```

2. `nativewind-env.d.ts` 파일 존재 여부 확인 (타입 지원):
   ```ts
   /// <reference types="nativewind/types" />
   ```

3. 컴포넌트가 NativeWind CSS interop를 지원하지 않는 서드파티인 경우:
   ```tsx
   import { cssInterop } from 'nativewind'
   cssInterop(ThirdPartyComponent, { className: 'style' })
   ```

4. Metro 캐시 초기화:
   ```bash
   npx expo start --clear
   ```

---

### 11.7 SVG import 오류

**증상**: `import Icon from '@/assets/images/icons/icon_back.svg'` 시 에러

**원인**: `metro.config.js`에 SVG transformer 미설정

**확인**:

```js
// metro.config.js — SVG transformer 설정 확인
config.transformer = {
  ...transformer,
  babelTransformerPath: require.resolve('react-native-svg-transformer'),
}
config.resolver = {
  ...resolver,
  assetExts: resolver.assetExts.filter((ext) => ext !== 'svg'),
  sourceExts: [...resolver.sourceExts, 'svg'],
}
```

`declarations.d.ts`에서 SVG 타입 선언 확인:

```ts
declare module '*.svg' {
  const content: React.FC<React.SVGProps<SVGSVGElement>>
  export default content
}
```

---

### 11.8 TypeScript 타입 에러 — 동적 라우트 경로

**증상**: `router.push(path)` 호출 시 `Type 'string' is not assignable to type 'Href'` 에러

**해결**: `toHref()` 유틸을 사용합니다:

```ts
import { toHref } from '@/shared/lib/router'

router.push(toHref(`/(app)/events/${id}`))
```

`as any`, `as Href` 모두 타입 우회이므로 금지. `toHref()`를 반드시 사용합니다.

---

### 11.9 Android 에뮬레이터 미감지

**증상**: Dev Client 설치 시 `adb devices`에 에뮬레이터가 안 보임

**공통 해결**:

1. Android Studio Device Manager 또는 `emulator -avd <이름>` 으로 에뮬레이터 실행
2. 에뮬레이터가 완전히 부팅된 후 `adb devices` 확인:
   ```bash
   adb devices
   # emulator-5554   device 가 보여야 함
   ```
3. `adb` 가 PATH 에 없으면 SDK platform-tools 경로를 추가

**macOS Homebrew 경로 (§6.4 경로 A) 추가 케이스**:

| 증상 | 원인 / 해결 |
|------|-------------|
| `sdkmanager: command not found` | `ANDROID_HOME` 미설정 또는 PATH 누락. §6.4 경로 A 2단계 `~/.zshrc` 재확인 후 `source ~/.zshrc` |
| `Unable to locate a Java Runtime` | `openjdk@17` 미설치 또는 `JAVA_HOME` 미설정. `brew install openjdk@17` 후 §6.4 경로 A 2단계의 JAVA_HOME export 적용 |
| `temurin` 설치 시 `sudo: a terminal is required` | `.pkg` 인스톨러는 sudo 필요. **`brew install openjdk@17`** (formula, sudo 불필요) 로 대체 |
| 에뮬레이터가 매우 느리거나 부팅 안됨 (Apple Silicon) | x86_64 시스템 이미지 사용 중. arm64 이미지로 재설치: `sdkmanager "system-images;android-35;google_apis;arm64-v8a"` |
| `pnpm dev:app` 의 `a` 키가 엉뚱한 AVD 를 띄우거나 "No AVD found" | AVD 가 여러 개라 첫 번째가 자동 선택됨. `~/.zshrc` 에 `export EXPO_ANDROID_AVD_NAME=moggoji-dev` 추가 후 `source ~/.zshrc`. 팀 표준은 §6.4-1 |
| `No development build (com.<slug>) for this project is installed` | 잔류 prebuild artifacts 가 원인 가능성. `appUser/{android,ios}` 디렉토리 + `appUser/.expo/{prebuild,xcodebuild*.log}` 삭제 후 `pnpm dev:app:clear` 재시작 (이 디렉토리들은 `.gitignore` 처리되므로 untracked) |

---

### 11.10 `expo prebuild` 시 segfault (Windows Node 22)

**증상**: `expo prebuild --platform android` 실행 시 exit code 3221225477 (0xC0000005)

**원인**: 일부 Windows 환경에서 Node 22.x의 V8 JIT 컴파일러가 Expo Config Plugin 실행 중 segfault를 발생시킨다. EAS 클라우드(Linux)에서는 문제 없음.

**해결**: `patches/@expo__cli@55.0.24.patch`가 적용되어 있으면 prebuild는 정상 동작한다. 패치 미적용 환경에서는 Node 20으로 prebuild만 실행:

```bash
# nvm-windows
nvm use 20.19.2 && npx expo prebuild --platform android --no-install && nvm use 22.21.1
```

> **참고**: prebuild는 EAS Build 내부에서도 실행되므로 패치는 유지한다. 로컬에서 prebuild가 필요한 경우(android/ 디렉터리 구조 확인 등)에만 해당.

---

### 11.11 Windows 한글 사용자명 — 에뮬레이터 BIOS 로드 실패

**증상**: `emulator -avd moggoji-dev` 실행 시 `qemu: could not load PC BIOS 'bios-256k.bin'` 에러 후 즉시 종료. Android Studio Device Manager 재생 버튼 클릭 시에도 동일 증상.

**원인**: Windows 사용자명에 한글(비-ASCII)이 포함된 경우 SDK 경로(`C:\Users\<한글>\AppData\Local\Android\Sdk`)를 에뮬레이터 내부 QEMU가 해석하지 못한다. BIOS 파일이 실제로 존재하지만 경로 인코딩 문제로 로드 실패.

> `patches/@expo__cli@55.0.24.patch`(Node 22 `fs.cpSync` segfault)도 동일한 한글 경로가 원인이다.

**해결**: ASCII 전용 경로에 Windows Junction을 만들어 SDK를 참조한다.

```powershell
# 1. Junction 생성 (관리자 권한 불필요)
cmd /c "mklink /J C:\Android-Sdk \"%LOCALAPPDATA%\Android\Sdk\""

# 2. 환경 변수 영구 설정 (User 범위)
[Environment]::SetEnvironmentVariable('ANDROID_HOME', 'C:\Android-Sdk', 'User')
[Environment]::SetEnvironmentVariable('ANDROID_SDK_ROOT', 'C:\Android-Sdk', 'User')

# 3. PATH에 platform-tools / emulator 추가 (기존 한글 경로 항목은 제거)
# 시스템 설정 > 환경 변수 > 사용자 변수 PATH에 추가:
#   C:\Android-Sdk\platform-tools
#   C:\Android-Sdk\emulator

# 4. 터미널·Android Studio·Cursor 재시작 후 확인
adb devices
emulator -avd moggoji-dev -no-snapshot
```

**주의**: Junction 생성 후 Android Studio 에서 SDK 경로를 `C:\Android-Sdk`로 재지정 (Settings → Languages & Frameworks → Android SDK → SDK Location).

---

## 참고 문서

- [ARCHITECTURE.md](./ARCHITECTURE.md) — 프로젝트 구조 및 아키텍처
- [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) — CI vs EAS, OTA, 릴리즈, EXPO_TOKEN
- [COMPONENT-GUIDE.md](./COMPONENT-GUIDE.md) — 컴포넌트 사용 가이드
- [FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md) — 개발 패턴 가이드
- [CONVENTION.md](./CONVENTION.md) — 코드 컨벤션
