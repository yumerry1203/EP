# appUser (moggoji) 개발 워크플로우 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **대상**: Expo Go에서 Dev Build로 전환한 뒤 실전 앱 개발 프로세스를 잡으려는 팀원  
> **버전·도구**: `fe/appUser/package.json` 및 Expo/EAS 공식 문서가 정본이다.  
> **상세 문서**: [expo/README.md](./expo/README.md)

---

## 목차

1. [전체 라이프사이클 한눈에 보기](#1-전체-라이프사이클-한눈에-보기)
2. [일상 개발 (매일)](#2-일상-개발-매일)
3. [Dev Build 최초 설치](#3-dev-build-최초-설치)
4. [Dev Build 재빌드 판단 기준](#4-dev-build-재빌드-판단-기준)
5. [내부 QA 배포](#5-내부-qa-배포)
6. [스토어 배포](#6-스토어-배포)
7. [루트 스크립트 레퍼런스](#7-루트-스크립트-레퍼런스)
8. [Windows 11 Android 환경 설정](#8-windows-11-android-환경-설정)
9. [플랫폼별 제약 사항](#9-플랫폼별-제약-사항)
10. [자주 하는 질문](#10-자주-하는-질문)

---

## 1. 전체 라이프사이클 한눈에 보기

```
┌─────────────────────────────────────────────────────────────────────┐
│  Dev Build 최초 생성 (1회)                                          │
│  pnpm -F appUser build:dev           → iOS 시뮬레이터 (macOS)       │
│  pnpm -F appUser build:dev:device    → Android/iOS 실기기           │
│  → .apk/.ipa 다운로드 → 기기에 설치                                 │
└─────────────────┬───────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  일상 개발 (매일 반복)                                              │
│  pnpm dev:app → Metro 시작 → i/a/w 키로 플랫폼 선택                │
│  JS 변경 → Fast Refresh 즉시 반영 → 재빌드 불필요                   │
└─────────────────┬───────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  내부 QA 배포 (스프린트/주 단위)                                    │
│  JS만 변경  → pnpm -F appUser update (OTA, 앱 재설치 불필요)        │
│  네이티브 변경 → pnpm -F appUser build:preview → .apk 링크 공유     │
└─────────────────┬───────────────────────────────────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────────────────────────────────┐
│  스토어 배포 (릴리즈)                                               │
│  pnpm build:app:prod → eas submit --profile production              │
│  긴급 패치: pnpm -F appUser update (OTA, 스토어 심사 없이 JS만 배포) │
└─────────────────────────────────────────────────────────────────────┘
```

---

## 2. 일상 개발 (매일)

Dev Build가 시뮬레이터/에뮬레이터/실기기에 **이미 설치된 상태**에서 시작한다.

```bash
# fe/ 루트에서
pnpm dev:app
```

Metro 번들러가 시작되면 터미널에 아래 단축키가 표시된다:

```
› Press a │ open Android (에뮬레이터 또는 USB 연결된 기기)
› Press i │ open iOS simulator (macOS만 가능)
› Press w │ open web (브라우저)
```

이후 JS/TSX 파일을 수정하면 **Fast Refresh**로 즉시 반영된다. Dev Build 재빌드는 필요 없다.

### 캐시 문제가 의심될 때

```bash
pnpm dev:app:clear    # Metro 캐시 초기화 후 시작
```

---

## 3. Dev Build 최초 설치

**Expo Go → Dev Build 전환 후, Dev Build를 한 번도 만들지 않았다면 이 단계가 필수다.**

### 3.1 EAS 로그인 확인

```bash
cd appUser
eas whoami
# fingate-platform 출력 확인. 안 나오면:
eas login
```

### 3.2 EAS 클라우드 빌드 (권장)

로컬에 Xcode/Android Studio 없이도 가능하다. EAS 클라우드가 빌드를 처리한다.

```bash
# iOS 시뮬레이터용 (macOS에서 사용)
pnpm -F appUser build:dev

# Android + iOS 실기기용
pnpm -F appUser build:dev:device
```

빌드 완료(보통 10~20분) 후:
1. EAS Dashboard 또는 터미널에 다운로드 링크 출력
2. **Android**: `.apk` 다운로드 → 에뮬레이터에 드래그앤드롭 또는 실기기에 전송 후 설치
3. **iOS**: `.app` 다운로드 → 시뮬레이터에 드래그앤드롭
4. **iOS 실기기**: 설치 링크를 기기에서 열기 → `설정 > 일반 > VPN 및 기기 관리`에서 신뢰 설정

설치 후 `pnpm dev:app` → `a`/`i` 키로 일상 개발 시작.

### 3.3 로컬 네이티브 빌드 — 권장하지 않음

일상 워크플로는 EAS Build 다. `expo run:android` / `expo run:ios` / `gradlew` 등 로컬 네이티브 빌드는 **권장하지 않는다** — Expo/RN 현업 표준이 EAS Build 이고, Windows + pnpm 환경에서는 `.pnpm/` 해시 경로가 CMake `CMAKE_OBJECT_PATH_MAX`(250자) 한도를 초과해 추가 설정(`LongPathsEnabled`) 없이는 빌드가 실패한다.

단, EAS 크레딧 소진이나 네이티브 코드 디버깅 등 예외 상황에서는 `npx expo prebuild` + Gradle/Xcode 로컬 빌드를 사용할 수 있다. 절차: [appUser/CLAUDE.md](../CLAUDE.md) 의 "에뮬레이터 / Dev Client" 섹션, [SETUP-GUIDE §6](./SETUP-GUIDE.md), [expo/05-xcode.md](./expo/05-xcode.md).

---

## 4. Dev Build 재빌드 판단 기준

### 재빌드 불필요 (대부분의 일상 작업)

| 변경 내용 | 필요한 조치 |
|----------|-----------|
| JS/TSX 코드 수정 | 없음 (Fast Refresh) |
| 스타일, UI 레이아웃 변경 | 없음 |
| `@repo/api`, `@repo/common-code` 변경 | Metro 재시작 (`pnpm dev:app:clear`) |
| `tailwind.config.js` 변경 | Metro 재시작 |
| 이미지 에셋 추가/변경 (JS require) | Metro 재시작 |

### 재빌드 필요

| 변경 내용 | 명령어 |
|----------|--------|
| `expo install expo-camera` 등 네이티브 모듈 추가 | `pnpm -F appUser build:dev` |
| `app.config.js` plugins 배열 변경 | `pnpm -F appUser build:dev` |
| iOS/Android 권한 추가 | `pnpm -F appUser build:dev` |
| 앱 아이콘, 스플래시 이미지 변경 | `pnpm -F appUser build:dev` |
| Expo SDK 버전 업그레이드 | `pnpm -F appUser build:dev` |

**한 줄 판단 기준**: `package.json`의 `expo-*`/`react-native-*` 의존성이 바뀌거나 `app.config.js`가 바뀌면 재빌드. 그 외는 Metro 재시작으로 충분.

---

## 5. 내부 QA 배포

### JS만 변경된 경우 — OTA (즉시 배포)

앱 재설치 없이, 기존 preview 빌드에 JS 번들만 업데이트한다.

```bash
pnpm -F appUser update
# 또는 채널/메시지 지정:
cd appUser && eas update --channel preview --message "v1.0.1 QA: 로그인 버그 수정"
```

테스터 기기에 설치된 앱이 다음 실행 시 자동으로 새 번들을 적용한다.

### 네이티브 변경이 있는 경우 — Preview 빌드

```bash
pnpm -F appUser build:preview
# EAS Dashboard에서 .apk/.ipa 링크 복사 → Slack으로 공유
```

상세: [expo/03-eas-build.md](./expo/03-eas-build.md), [expo/04-eas-update.md](./expo/04-eas-update.md)

---

## 6. 스토어 배포

```bash
# 1. Production 빌드 생성
pnpm build:app:prod

# 2. 스토어 제출
cd appUser
eas submit --profile production --platform android  # Google Play
eas submit --profile production --platform ios       # App Store
```

### 긴급 패치 (Hot Fix)

JS만 수정한 경우 스토어 재심사 없이 OTA로 즉시 배포 가능:

```bash
cd appUser
eas update --channel production --message "v1.0.1 핫픽스: 결제 버그 수정"
```

상세: [expo/03-eas-build.md](./expo/03-eas-build.md) §5, [APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md)

---

## 7. 루트 스크립트 레퍼런스

`fe/package.json` 기준. 모든 명령은 `fe/` 루트에서 실행한다.

### 개발 서버

| 명령어 | 설명 |
|--------|------|
| `pnpm dev:app` | Metro 번들러 시작 |
| `pnpm dev:app:clear` | Metro 캐시 초기화 후 시작 |

### 로컬 네이티브 실행 / Prebuild — 권장하지 않음

로컬 네이티브 실행 / Prebuild 전용 `pnpm` 스크립트는 두지 않는다. 일상 워크플로는 위 "EAS 클라우드 빌드" 표의 명령으로 수행한다. 예외 상황(EAS 크레딧 제한, 네이티브 디버깅 등)에서 로컬 빌드가 필요하면 `appUser/` 디렉터리에서 `npx expo prebuild` 후 Gradle/Xcode 를 직접 사용한다. 자세한 절차는 §3.3, §10 Q4, [SETUP-GUIDE §6](./SETUP-GUIDE.md), [expo/05-xcode.md](./expo/05-xcode.md) 참고.

### EAS 클라우드 빌드

> dev/preview·OTA·디바이스 등록은 루트 별칭을 두지 않는다 — `fe/` 루트에서 `pnpm -F appUser <script>` 로 실행(`build:app:prod` 만 루트 별칭 유지). appUser/ 안에서는 `pnpm build:dev` 등 짧은 형태.

| 명령어 | 설명 | 용도 |
|--------|------|------|
| `pnpm -F appUser build:dev` | EAS Development 빌드 (iOS 시뮬레이터) | 최초 Dev Build 생성 |
| `pnpm -F appUser build:dev:device` | EAS Development 빌드 (실기기) | Android/iOS 실기기 Dev Build |
| `pnpm -F appUser build:preview` | EAS Preview 빌드 | 내부 QA 배포 |
| `pnpm build:app:prod` | EAS Production 빌드 | 스토어 제출 |
| `pnpm -F appUser update` | EAS OTA 업데이트 | JS만 변경 시 즉시 배포 |

### 검증·유틸

| 명령어 | 설명 |
|--------|------|
| `pnpm lint` | webAdmin + appUser ESLint |
| `pnpm type-check` | 전체 워크스페이스 tsc |
| `pnpm test:app` | appUser Jest |
| `pnpm check` | lint + type-check + test 통합 실행 |
| `pnpm clean` | 전체 `node_modules` + design-token `dist` 삭제 |

---

## 8. Windows 11 Android 환경 설정

> **macOS 사용자**: 이 섹션은 Windows 11 한정. macOS 의 SDK·에뮬레이터 셋업은 [SETUP-GUIDE §6.4 경로 A (Homebrew CLI)](./SETUP-GUIDE.md) 참고.

### 방법 A: EAS 클라우드만 사용 (권장, 추가 설치 없음)

로컬에 Android Studio를 설치하지 않아도 된다. EAS 클라우드가 빌드를 처리한다.

```bash
# Dev Build APK 생성 (EAS 클라우드)
pnpm -F appUser build:dev:device

# 빌드 완료 후 .apk 다운로드
# → Android 실기기에 USB/파일 전송으로 설치
# → 또는 Android 에뮬레이터에 드래그앤드롭 (에뮬레이터만 별도 설치)

# 이후 일상 개발
pnpm dev:app → 'a' 키
```

소규모 팀에서는 이 방식이 현실적이다. 빌드는 EAS 클라우드에 맡기고, 로컬에서는 Metro 서버만 띄운다.

### 방법 B: 로컬 에뮬레이터 + `expo run:android` (선택)

로컬에서 Android 에뮬레이터를 직접 돌리고 싶다면 아래 과정이 필요하다.

#### 1단계: Android Studio 설치

[developer.android.com/studio](https://developer.android.com/studio)에서 다운로드. 설치 시 기본 설정(Android SDK + AVD 포함)으로 진행한다.

#### 2단계: 환경변수 설정

시스템 환경변수에 추가:

```
ANDROID_HOME = C:\Users\<사용자명>\AppData\Local\Android\Sdk
```

PATH에 추가:

```
%ANDROID_HOME%\platform-tools
%ANDROID_HOME%\emulator
```

터미널 재시작 후 확인:

```bash
adb --version    # Android Debug Bridge version X.X.X
emulator -version  # Android emulator version X.X.X
```

#### 3단계: 에뮬레이터 생성

1. Android Studio 실행 → `Device Manager` (우측 세로 탭)
2. `Create Device` → **Pixel 8** (또는 최신 Pixel)
3. System Image → **API 35** (Android 15) 권장, x86_64 이미지 선택
4. Finish → Play 버튼으로 에뮬레이터 실행

#### 4단계: 사용

Dev Client APK 가 에뮬레이터에 이미 설치돼 있어야 한다(§3.2 EAS 클라우드 빌드 참고). 이후:

```bash
# 에뮬레이터가 켜진 상태에서:
pnpm dev:app     # Metro 시작 후 'a' 키 입력
```

#### 에뮬레이터 연결 안 될 때

```bash
# 에뮬레이터 감지 확인
adb devices
# emulator-5554   device 가 보여야 함

# 연결 안 되면 adb 재시작
adb kill-server && adb start-server
```

---

## 9. 플랫폼별 제약 사항

| 개발 환경 | Android | iOS |
|----------|---------|-----|
| **Windows** | 에뮬레이터 가능, 실기기 가능 | **불가** (Xcode/시뮬레이터 없음) |
| **macOS** | 에뮬레이터 가능, 실기기 가능 | 시뮬레이터 가능, 실기기 가능 |

### Windows에서 iOS 테스트하는 방법

1. **EAS Dev Build** — `pnpm -F appUser build:dev:device`로 iOS 실기기용 빌드를 EAS 클라우드에서 생성 → iOS 실기기에 설치 → `pnpm dev:app`로 Metro 연결 (같은 Wi-Fi 필요)
2. **macOS 기기 빌림** — 시뮬레이터는 macOS에서만 가능
3. **EAS Preview 빌드** — iOS 테스트는 QA 단계에서 Preview 빌드로 실기기 확인

실무에서는 **Android를 주 개발 환경으로 사용**하고, iOS는 QA 단계에서 Preview 빌드로 검증하는 팀이 많다.

---

## 10. 자주 하는 질문

### Q1. Expo Go에서 Dev Build로 전환하면 뭐가 달라지나?

**일상 개발 흐름은 동일하다.** `pnpm dev:app` → `a`/`i` 키 → 코드 수정 → Fast Refresh.

달라지는 점은 **앱 설치 방식**뿐이다:
- Expo Go: 앱스토어에서 다운
- Dev Build: EAS로 빌드해서 직접 설치 (최초 1회, 네이티브 변경 시 재빌드)

그 대신 `expo-secure-store`, `@gorhom/bottom-sheet` 등 Expo Go에서 안 되던 네이티브 모듈이 전부 동작한다.

### Q2. APK는 어떻게 만드나?

```bash
# 개발용 APK (Dev Build, dev 서버 연결)
pnpm -F appUser build:dev:device

# QA/사내 배포용 APK (prod 서버)
pnpm -F appUser build:preview

# 스토어 제출용 AAB (Google Play)
pnpm build:app:prod
```

모두 EAS 클라우드에서 빌드된다. 로컬에 Android SDK가 없어도 된다.

### Q3. `play-store-key.json`은 언제 필요한가?

**`eas submit`(스토어 제출) 단계에서만 필요하다.** 빌드(`eas build`) 자체는 없어도 된다.

파일 위치: `fe/appUser/play-store-key.json` (`.gitignore` 등록됨)
발급 방법: [expo/07-google-setup.md](./expo/07-google-setup.md)

### Q4. `prebuild`는 언제 쓰나?

`expo prebuild`는 `app.config.js` 를 바탕으로 `ios/`, `android/` 네이티브 디렉터리를 로컬에 생성한다. **EAS 클라우드 빌드는 prebuild 를 자동으로 실행**하므로 일상 워크플로에서는 별도로 돌릴 필요가 없다(§3.3). 다음 상황에서만 로컬에서 직접 실행한다:

- Xcode / Android Studio 로 네이티브 코드를 직접 디버깅할 때
- 네이티브 프로젝트 설정 (Info.plist, AndroidManifest, build.gradle 등) 을 확인·검증할 때
- EAS 크레딧이 소진돼 로컬 빌드로 우회해야 할 때

명령 예: `cd appUser && npx expo prebuild --platform ios` (또는 `--platform android` · `--clean`). 재실행 트리거와 플랫폼별 빌드 후속 절차는 [SETUP-GUIDE §6 / §7](./SETUP-GUIDE.md) 및 [expo/05-xcode.md](./expo/05-xcode.md) 참고.

### Q5. EAS 빌드 비용은?

Expo Free tier: 월 30회 빌드 크레딧. 개발 초기에는 충분하다. 팀 규모가 커지면 Pro 플랜 검토. [expo.dev/pricing](https://expo.dev/pricing)

### Q6. Dev Build가 설치된 기기에서 Metro 연결이 안 된다

1. PC와 기기가 **같은 Wi-Fi**인지 확인
2. Windows 방화벽에서 `node.exe` 또는 **포트 8081** 인바운드 허용
3. 기업 네트워크에서 mDNS가 차단되면 터널 모드 사용:
   ```bash
   cd appUser && npx expo start --tunnel
   ```

---

## 관련 문서

- **[expo/README.md](./expo/README.md)** — Expo 토픽별 심화 (01~08)
- **[APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md)** — 스토어·키·`eas.json`
- **[SETUP-GUIDE.md](./SETUP-GUIDE.md)** — 개발 환경
- **[BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md)** — CI/EAS·테스트 전략
