# Xcode 로컬 개발 가이드

> `fe/appUser/.gitignore` 기준 **`/ios`** 는 생성물로 두고 미커밋한다. 아래 절차는 현재 레포 정책과 동일하다고 가정한다.

> 대상: 네이티브 디버깅, 로컬 시뮬레이터 제어, iOS 코드 서명 확인이 필요한 팀원

---

## 목차

1. [언제 Xcode가 필요한가](#1-언제-xcode가-필요한가)
2. [사전 요건](#2-사전-요건)
3. [expo prebuild — ios/ 디렉토리 생성](#3-expo-prebuild--ios-디렉토리-생성)
4. [Xcode 열기](#4-xcode-열기)
5. [ios/ 디렉토리 관리 정책](#5-ios-디렉토리-관리-정책)
6. [Xcode에서 시뮬레이터 실행](#6-xcode에서-시뮬레이터-실행)
7. [Xcode에서 실기기 연결](#7-xcode에서-실기기-연결)
8. [코드 서명 경고 해결](#8-코드-서명-경고-해결)
9. [주의사항](#9-주의사항)

---

## 1. 언제 Xcode가 필요한가

대부분의 개발 작업은 EAS Build + Metro로 가능하다. 다음 상황에서만 Xcode가 필요하다:

| 상황 | Xcode 필요 여부 |
|------|---------------|
| 일반 JS/UI 개발 | 불필요 (Metro + Dev Client) |
| iOS 네이티브 크래시 스택 확인 | 필요 |
| iOS 시뮬레이터 세부 제어 (위치 시뮬레이션 등) | 필요 |
| 네이티브 로그 확인 (NSLog, print) | 필요 |
| Apple 인증서·프로비저닝 상태 확인 | 필요 |
| 로컬 iOS 빌드 테스트 (EAS 없이) | 필요 |

---

## 2. 사전 요건

- macOS (Windows/Linux 불가 — iOS 개발은 macOS 전용)
- App Store에서 **Xcode** 최신 버전 설치

Xcode 설치 확인:

```bash
xcode-select --version
# xcode-select version 2397. (또는 유사한 버전)
```

Command Line Tools가 없으면:

```bash
xcode-select --install
```

---

## 3. expo prebuild — ios/ 디렉토리 생성

`expo prebuild`는 `app.config.js`를 기반으로 **네이티브 프로젝트(`ios/`, `android/`)를 생성**하는 명령어다. Xcode를 열거나 로컬 빌드를 하려면 이 단계가 먼저 필요하다.

```bash
cd fe/appUser

# iOS만 prebuild (빠름)
npx expo prebuild --platform ios

# Android만 prebuild
npx expo prebuild --platform android

# 완전 재생성 (ios/, android/ 삭제 후 재생성)
npx expo prebuild --clean

# iOS만 완전 재생성
npx expo prebuild --clean --platform ios
```

`--clean` 옵션은 기존 `ios/` 디렉토리를 **완전히 삭제**하고 다시 만든다. 네이티브 파일을 수동으로 수정한 내용이 있다면 사라지니 주의.

---

## 4. Xcode 열기

`ios/` 디렉토리가 생성된 후:

```bash
cd fe/appUser
xed ios
# fe/appUser/ios/moggoji.xcworkspace 를 Xcode로 열음
```

`xed ios`는 `ios/` 디렉토리에서 `.xcworkspace` 파일을 자동으로 찾아 Xcode를 실행한다.

직접 열 경우:
1. Finder에서 `fe/appUser/ios/moggoji.xcworkspace` 파일 더블클릭
2. `.xcodeproj`가 아닌 반드시 **`.xcworkspace`**를 열어야 CocoaPods 의존성이 포함된다

---

## 5. ios/ 디렉토리 관리 정책

이 프로젝트는 `ios/` 디렉토리를 **`.gitignore`에 포함**한다. 즉, 커밋하지 않는다.

이유:
- EAS Build가 클라우드에서 `expo prebuild`를 자동 실행하므로 로컬 `ios/`가 필요 없다
- `ios/` 파일은 `app.config.js`와 `packages/`로부터 결정론적으로 재생성된다
- 커밋하면 대용량 파일 + CocoaPods 충돌 등 관리 부담이 크다

따라서:
- **로컬 디버깅용**으로만 `ios/`를 생성한다
- `app.config.js` plugins가 변경되면 `npx expo prebuild --clean --platform ios`로 재생성한다
- `ios/` 내 네이티브 파일을 수동 변경해도 커밋하지 않는다 (영구 반영 불가)

---

## 6. Xcode에서 시뮬레이터 실행

1. Xcode에서 `fe/appUser/ios/moggoji.xcworkspace` 열기
2. 상단 시뮬레이터 선택 드롭다운에서 원하는 기기 선택 (예: iPhone 15 Pro)
3. `Product → Run` 또는 `⌘R` 로 빌드 + 시뮬레이터 실행

**Metro 서버가 필요하다**: Xcode로 앱을 실행해도 JS 번들은 Metro에서 받아온다.

```bash
# 별도 터미널에서
cd fe
pnpm dev:app
```

---

## 7. Xcode에서 실기기 연결

1. iPhone을 Mac에 USB로 연결
2. Xcode 상단 드롭다운에서 연결된 기기 선택
3. **Signing & Capabilities** 탭 → Team 선택 (Apple Developer 계정 필요)
4. 기기를 신뢰함 처리 (iPhone 화면에 팝업)
5. `⌘R`로 실행

기기가 목록에 안 보이면:
- `Window → Devices and Simulators` 에서 기기 등록
- Apple Developer 계정의 Devices에 UDID 등록 필요 (→ [06-apple-setup.md](./06-apple-setup.md))

---

## 8. 코드 서명 경고 해결

Xcode에서 "Signing for moggoji requires a development team" 경고가 나타나면:

1. Xcode → `moggoji` 타겟 선택 → `Signing & Capabilities`
2. `Team` 드롭다운에서 Apple Developer 계정 선택
3. `Bundle Identifier`가 `kr.co.moggoji.app`인지 확인

**중요**: 이 Xcode 서명 설정은 **로컬 개발용**이다. EAS Build는 `eas credentials`로 별도 관리한다. Xcode에서 서명을 변경해도 EAS 빌드에는 영향 없다.

EAS 자격증명 관리: [08-credentials.md](./08-credentials.md)

---

## 9. 주의사항

### `expo prebuild --clean`은 ios/ 완전 삭제

```bash
npx expo prebuild --clean   # ios/, android/ 모두 삭제 후 재생성
```

네이티브 파일을 수동으로 수정했다면 **모두 사라진다**. 영구 반영이 필요한 네이티브 변경은 반드시 `app.config.js` plugin 방식으로 처리해야 한다.

### CocoaPods 의존성

`expo prebuild` 완료 후 `ios/Podfile.lock`이 생성된다. 이후 Pod 설치가 자동으로 실행되지 않은 경우:

```bash
cd fe/appUser/ios
pod install
```

### 로컬 빌드 vs EAS Build

로컬에서 `⌘R`로 빌드하는 것과 `eas build`는 결과물이 다를 수 있다:
- 로컬: 개발 서명, 로컬 환경 변수
- EAS: `eas.json` env, EAS 서명, 클라우드 캐시

스토어 제출용 빌드는 항상 EAS Build를 사용한다. (→ [03-eas-build.md](./03-eas-build.md))
