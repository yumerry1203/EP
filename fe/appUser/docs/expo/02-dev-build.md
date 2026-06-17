# Expo Dev Build 가이드

> 대상: 네이티브 모듈이 필요한 개발 환경을 구축하려는 팀원

---

## 목차

1. [Dev Build란?](#1-dev-build란)
2. [사전 요건](#2-사전-요건)
3. [이 프로젝트 EAS 프로파일 구조](#3-이-프로젝트-eas-프로파일-구조)
4. [iOS 시뮬레이터 빌드](#4-ios-시뮬레이터-빌드)
5. [iOS 실기기 빌드](#5-ios-실기기-빌드)
6. [Android Dev Build](#6-android-dev-build)
7. [빌드 후 Metro 서버 연결](#7-빌드-후-metro-서버-연결)
8. [재빌드가 필요한 경우 vs OTA로 해결 가능한 경우](#8-재빌드가-필요한-경우-vs-ota로-해결-가능한-경우)

---

## 1. Dev Build란?

Dev Build는 **Expo Go의 한계를 극복한 커스텀 개발 클라이언트**다. `expo-dev-client` 패키지를 포함한 네이티브 빌드(`.ipa`/`.apk`)를 기기에 설치하면, 이후 JS 변경은 로컬 Metro 서버에서 Hot Reload로 즉시 반영된다.

Expo Go와의 차이:

| 항목 | Expo Go | Dev Build |
|------|---------|-----------|
| 설치 방법 | App Store / Google Play | EAS 클라우드 빌드 → 설치 |
| 커스텀 네이티브 모듈 | 불가 | 가능 |
| `expo-secure-store` | 불가 | 가능 |
| `@gorhom/bottom-sheet` | 불가 | 가능 |
| JS 핫 리로드 | 가능 | 가능 |

**한마디로**: Dev Build를 한 번 설치하면 Expo Go처럼 쓰되, 네이티브 모듈도 모두 동작한다.

---

## 2. 사전 요건

### EAS CLI 설치

```bash
npm install -g eas-cli

# 설치 확인
eas --version
# 18.4.0 이상이어야 한다 (이 프로젝트 eas.json cli.version 요구사항)
```

### EAS 계정 로그인

```bash
eas login
# fingate-platform 조직 계정으로 로그인
```

로그인 상태 확인:

```bash
eas whoami
# fingate-platform 출력 확인
```

---

## 3. 이 프로젝트 EAS 프로파일 구조

`fe/appUser/eas.json`에 5개 프로파일이 정의되어 있다:

```
base                 ← 공통 설정 (캐시 키, 환경변수 기본값)
 ├── development     ← Dev Client, iOS 시뮬레이터, dev 서버
 ├── development:device ← Dev Client, 실기기, dev 서버
 ├── preview         ← 내부 QA 배포, prod 서버
 └── production      ← 스토어 제출, prod 서버
```

**개발용 프로파일(development, development:device)**의 특징:
- `developmentClient: true` — `expo-dev-client` 포함
- `distribution: internal` — 스토어 외 내부 배포
- `channel: development` — OTA development 채널
- `API_BASE_URL: https://eventflow-gw-dev.fingate.kr` — dev 서버 연결

---

## 4. iOS 시뮬레이터 빌드

시뮬레이터는 macOS + Xcode가 설치된 로컬에서만 실행할 수 있다.

```bash
cd fe/appUser
pnpm build:dev
# = eas build --profile development --platform ios
```

빌드가 완료되면 EAS가 `.app` 파일 링크를 출력한다. 시뮬레이터가 이미 열려 있으면 자동 설치를 시도한다.

수동 설치:
1. EAS 대시보드(https://expo.dev/accounts/fingate-platform/projects/moggoji)에서 빌드 다운로드
2. Xcode Simulator 열기 → 메뉴 File → Open Simulator → `.app` 파일 드래그 앤 드롭

---

## 5. iOS 실기기 빌드

실기기는 Apple Developer 계정과 기기 등록이 필요하다. (→ [06-apple-setup.md](./06-apple-setup.md))

```bash
cd fe/appUser
pnpm build:dev:device
# = eas build --profile development:device --platform ios
```

빌드 완료 후:
1. EAS가 QR 코드 또는 설치 링크를 출력한다
2. iOS 기기에서 해당 링크를 열면 TestFlight 없이 직접 설치된다
3. `설정 → 일반 → VPN 및 기기 관리`에서 기업 앱 신뢰 설정이 필요할 수 있다

---

## 6. Android Dev Build

Android 실기기 또는 에뮬레이터용 Dev Build:

```bash
cd fe/appUser

# 실기기 (APK 형태로 직접 설치)
eas build --profile development:device --platform android

# 빌드 완료 후 출력된 링크에서 .apk 다운로드
# Android 기기에서 "알 수 없는 소스" 허용 후 APK 설치
```

---

## 7. 빌드 후 Metro 서버 연결

Dev Build는 네이티브 셸만 포함한다. JS 코드는 **로컬 Metro 서버에서 받아온다**.

```bash
# fe/ 루트에서
pnpm dev:app
# = pnpm --filter appUser start → expo start (--offline/--clear 아님)
# 캐시 클리어가 필요하면: pnpm dev:app:clear (appUser 의 start:clear 스크립트)
```

터미널에 QR 코드가 출력되면:
- **iOS**: 카메라 앱으로 QR 스캔 → Dev Client 앱으로 열기
- **Android**: Dev Client 앱 내 QR 스캔 또는 "Enter URL manually" 입력

기기와 PC가 **같은 Wi-Fi**에 있어야 한다.

---

## 8. 재빌드가 필요한 경우 vs OTA로 해결 가능한 경우

### 재빌드가 필요한 경우 (EAS Build 다시 실행)

| 변경 내용 | 이유 |
|----------|------|
| 새 네이티브 모듈 설치 (`expo install`, `npm install`) | 네이티브 코드 링크 필요 |
| `app.config.js` plugins 추가/변경 | 네이티브 설정 재생성 필요 |
| iOS 권한(NSPhotoLibraryUsage 등) 추가 | `Info.plist` 변경 필요 |
| 앱 아이콘, 스플래시 이미지 변경 | 네이티브 에셋 변경 필요 |
| Expo SDK 업그레이드 | 전체 네이티브 빌드 재생성 |

### OTA(Metro/EAS Update)로 해결 가능한 경우

| 변경 내용 | 이유 |
|----------|------|
| JS/TS 코드 변경 | JS 번들만 변경 |
| UI 레이아웃, 스타일 수정 | JS 번들만 변경 |
| API 호출 로직 수정 | JS 번들만 변경 |
| 이미지 에셋 변경 (JS로 require하는 것) | JS 번들 + 에셋만 변경 |
| `tailwind.config.js` 변경 | NativeWind는 JS 빌드타임 처리 |

OTA 배포 방법: [04-eas-update.md](./04-eas-update.md)
