# EAS Build 가이드 (preview / production)

> 대상: QA 배포 또는 스토어 제출 빌드가 필요한 팀원

---

## 목차

1. [EAS Build란?](#1-eas-build란)
2. [EAS CLI 설치 및 로그인](#2-eas-cli-설치-및-로그인)
3. [이 프로젝트 eas.json 구조](#3-이-프로젝트-easjson-구조)
4. [preview 빌드 (QA·사내 배포)](#4-preview-빌드-qa사내-배포)
5. [production 빌드 (스토어 제출)](#5-production-빌드-스토어-제출)
6. [iOS 코드 서명](#6-ios-코드-서명)
7. [Android 코드 서명](#7-android-코드-서명)
8. [빌드 캐시 전략](#8-빌드-캐시-전략)
9. [버전 관리 정책](#9-버전-관리-정책)
10. [EAS 대시보드](#10-eas-대시보드)
11. [빌드 실패 시 기본 대응](#11-빌드-실패-시-기본-대응)

---

## 1. EAS Build란?

EAS Build는 **Expo 클라우드 빌드 서비스**다. 로컬에 Xcode/Android SDK가 없어도 `.ipa`/`.apk`/`.aab`를 클라우드에서 생성해준다.

주요 특징:
- macOS 빌드 머신에서 자동으로 iOS 빌드
- Linux 빌드 머신에서 자동으로 Android 빌드
- 코드 서명(인증서·키스토어) 자동 관리 옵션
- 빌드 로그 실시간 확인 가능

---

## 2. EAS CLI 설치 및 로그인

```bash
npm install -g eas-cli

# 버전 확인 (이 프로젝트는 18.4.0 이상 필요)
eas --version

# Expo 계정 로그인
eas login
# fingate-platform 계정으로 로그인

# 로그인 상태 확인
eas whoami
```

---

## 3. 이 프로젝트 eas.json 구조

`fe/appUser/eas.json`의 **base + extends 패턴**:

```json
{
  "build": {
    "base": {
      "cache": {
        "key": "v1-pnpm-moggoji",
        "paths": ["node_modules", "../node_modules"]
      },
      "env": {
        "EXPO_NO_METRO_WORKSPACE_ROOT": "1",
        "SYSTEM_CODE": "MOGGOJI",
        "EXPO_PUBLIC_APP_PLATFORM": "app"
      }
    },
    "development": { "extends": "base", ... },
    "development:device": { "extends": "base", ... },
    "preview": {
      "extends": "base",
      "distribution": "internal",
      "channel": "preview",
      "env": { "API_BASE_URL": "https://eventflow-gw.fingate.kr" }
    },
    "production": {
      "extends": "base",
      "distribution": "store",
      "channel": "production",
      "env": { "API_BASE_URL": "https://eventflow-gw.fingate.kr" }
    }
  }
}
```

**포인트**:
- `base`에서 캐시 키·공통 env를 정의하고, 각 프로파일이 `extends`로 상속
- `preview`와 `production` 모두 **prod 서버**(`eventflow-gw.fingate.kr`) 사용
- `distribution: internal` — preview는 스토어 외 내부 배포
- `distribution: store` — production은 스토어 제출용

---

## 4. preview 빌드 (QA·사내 배포)

preview 빌드는 **QA팀·내부 테스터**에게 배포하는 빌드다. 스토어 심사 없이 직접 설치할 수 있다.

```bash
cd fe/appUser

# iOS preview 빌드
eas build --profile preview --platform ios

# Android preview 빌드
eas build --profile preview --platform android

# 단축 명령 (package.json scripts)
pnpm build:preview
# = eas build --profile preview
# 플랫폼은 CLI 인터랙션으로 선택(EAS 버전별 프롬프트). 명시 시: `--platform ios` 또는 `--platform android`
```

빌드가 시작되면 EAS 대시보드 URL이 출력된다. 빌드 완료(보통 10~20분)까지 기다리거나, 터미널을 닫아도 클라우드에서 계속 빌드된다.

빌드 완료 후:
1. EAS 대시보드 또는 이메일로 다운로드 링크 수신
2. iOS: `.ipa` → TestFlight 내부 그룹에 업로드하거나 직접 설치 링크 공유
3. Android: `.apk` → 테스터에게 파일 직접 전달 또는 EAS 링크 공유

---

## 5. production 빌드 (스토어 제출)

production 빌드는 **App Store / Google Play에 제출**하는 빌드다.

```bash
cd fe/appUser

# iOS production 빌드
eas build --profile production --platform ios

# Android production 빌드
eas build --profile production --platform android

# 단축 명령
pnpm build:prod
```

빌드 완료 후 스토어 제출:

```bash
# App Store Connect에 제출 (iOS)
eas submit --profile production --platform ios

# Google Play에 제출 (Android)
eas submit --profile production --platform android
```

스토어 계정 설정 상세: [06-apple-setup.md](./06-apple-setup.md), [07-google-setup.md](./07-google-setup.md)

---

## 6. iOS 코드 서명

iOS 앱 배포에는 Apple 인증서 + 프로비저닝 프로파일이 반드시 필요하다.

**EAS 자동 관리 (권장)**: 빌드 시 EAS가 Apple 계정과 통신해서 인증서·프로비저닝을 자동 생성/갱신한다.

```bash
# 첫 빌드 시 Apple 계정 자격증명 입력 프롬프트가 나타남
eas build --profile production --platform ios
# → Apple ID 입력
# → 2FA 코드 입력
# → EAS가 인증서·프로비저닝 자동 생성
```

Apple 계정 설정 상세: [06-apple-setup.md](./06-apple-setup.md)

자격증명 현황 확인:

```bash
eas credentials --platform ios
```

---

## 7. Android 코드 서명

Android 앱 업데이트에는 동일한 Keystore로 서명해야 한다. **Keystore를 분실하면 앱을 업데이트할 수 없다.**

**EAS 자동 관리 (강력 권장)**:

```bash
# 첫 Android 빌드 시 Keystore 자동 생성 및 EAS 서버에 암호화 저장
eas build --profile production --platform android

# 자격증명 확인
eas credentials --platform android
```

Keystore 백업 방법: [08-credentials.md](./08-credentials.md)

---

## 8. 빌드 캐시 전략

이 프로젝트는 `pnpm` 모노레포 구조이므로 다음과 같이 캐시를 설정한다:

```json
"cache": {
  "key": "v1-pnpm-moggoji",
  "paths": ["node_modules", "../node_modules"]
}
```

- `v1-pnpm-moggoji`: 캐시 무효화가 필요하면 키를 `v2-pnpm-moggoji`로 변경
- `paths`: `appUser/node_modules`와 루트 `node_modules` 모두 캐시 (모노레포 구조 대응)

---

## 9. 버전 관리 정책

이 프로젝트는 두 가지 버전 값을 관리한다:

### app version (사용자 표시 버전)

`fe/appUser/app.config.js`의 `version` 필드로 관리한다:

```javascript
version: '1.0.0',  // 앱 스토어에 표시되는 버전
```

eas.json 은 `appVersionSource: "remote"` 를 쓴다 — 사용자 표시 `version`("1.0.0")은 `app.config.js`에서 읽고, 내부 빌드 번호(versionCode·buildNumber)는 EAS 서버가 관리한다.

### versionCode / buildNumber (내부 빌드 번호)

`appVersionSource: "remote"` + `production` 프로파일 `autoIncrement: true` 로, `versionCode`·`buildNumber` 는 **EAS 서버가 단일 출처로 자동 증가**시킨다. 따라서 **`app.config.js` 에 `android.versionCode`·`ios.buildNumber` 를 두지 않는다**(원격이 단일 출처 — 수동 bump 불필요). Play / App Store 는 이전보다 큰 값만 허용하는데, 이 자동 증가가 보장한다. (로컬 테스트 빌드는 스토어에 올리지 않으므로 빌드 번호가 의미 없다 — 기본값으로 충분.)

### runtimeVersion 정책

```javascript
runtimeVersion: { policy: 'appVersion' }
```

이 설정의 의미: **앱 버전(1.0.0)이 같아야 OTA 업데이트가 적용된다.**

예시:
- 앱 스토어에 v1.0.0이 깔려 있음
- `eas update --channel production` 실행
- v1.0.0 사용자만 이 OTA를 받는다
- v0.9.x 사용자는 런타임 버전이 달라 OTA를 받지 않는다

따라서 **네이티브 변경이 있어서 app version을 올리면, 이전 버전 사용자에게 OTA가 전달되지 않는다**. 반드시 새 빌드를 스토어에 올려야 한다.

---

## 10. EAS 대시보드

빌드 이력, 다운로드, 로그 확인:

https://expo.dev/accounts/fingate-platform/projects/moggoji

---

## 11. 빌드 실패 시 기본 대응

```bash
cd fe/appUser

# 1. ios/ 디렉토리 완전 재생성 후 재빌드
npx expo prebuild --clean

# 2. EAS 빌드 재시도
eas build --profile preview --platform ios
```

자주 발생하는 오류:

| 오류 | 원인 | 해결 |
|------|------|------|
| `Error: EXPO_NO_METRO_WORKSPACE_ROOT` 관련 | 모노레포 Metro 설정 | eas.json base.env에 이미 설정됨, 재확인 |
| 코드 서명 오류 | Apple 인증서 만료 | `eas credentials --platform ios` 로 재생성 |
| `pnpm install` 실패 | 캐시 오염 | eas.json cache key를 `v2-...`로 변경 |
| Metro 번들링 오류 | TS/JS 컴파일 에러 | `pnpm -F appUser type-check` 로컬에서 먼저 확인 |

Xcode 로컬 디버깅: [05-xcode.md](./05-xcode.md)
