# Expo Go 개발 가이드

> 대상: 로컬에서 앱을 빠르게 실행해 보고 싶은 초보자

---

## 목차

1. [Expo Go란?](#1-expo-go란)
2. [언제 쓰고, 언제 못 쓰는가](#2-언제-쓰고-언제-못-쓰는가)
3. [설치](#3-설치)
4. [이 프로젝트에서 시작하기](#4-이-프로젝트에서-시작하기)
5. [이 프로젝트에서의 한계](#5-이-프로젝트에서의-한계)

---

## 1. Expo Go란?

Expo Go는 **Expo 공식 클라이언트 앱**이다. 앱 스토어에서 설치한 뒤 QR 코드를 스캔하면, 로컬 Metro 번들러가 서빙하는 JS 코드를 즉시 실행할 수 있다.

핵심 이점:
- 네이티브 빌드(`.ipa`/`.apk`) 없이 **수 초 안에 앱 실행**
- 코드 변경 시 **Hot Reload** 즉시 반영
- iOS/Android 실기기 모두 지원

---

## 2. 언제 쓰고, 언제 못 쓰는가

| 상황 | Expo Go 가능? |
|------|-------------|
| UI 레이아웃·스타일 작업 | 가능 |
| TanStack Query, Zustand, 폼 로직 | 가능 |
| 순수 JS/TS 로직 | 가능 |
| `expo-secure-store` (토큰 저장) | **불가** — Dev Build 필요 |
| `@gorhom/bottom-sheet` | **불가** — Dev Build 필요 |
| `expo-dev-client` | **불가** — Dev Build 필요 |
| `react-native-gesture-handler` (일부 고급 제스처) | **불가** — Dev Build 필요 |
| 커스텀 네이티브 모듈 | **불가** — Dev Build 필요 |

**결론**: Expo Go는 빠른 프로토타이핑용이다. 이 프로젝트는 `expo-secure-store` 등 네이티브 의존성이 포함되어 있어 **실제 기능 개발에는 Dev Build를 권장**한다. (→ [02-dev-build.md](./02-dev-build.md))

---

## 3. 설치

**iOS**: App Store에서 "Expo Go" 검색 후 설치

**Android**: Google Play에서 "Expo Go" 검색 후 설치

Expo Go 앱 버전은 Expo SDK 버전과 일치해야 한다. 이 프로젝트는 **Expo SDK 55**를 사용하므로, Expo Go 앱도 SDK 55를 지원하는 최신 버전이어야 한다.

---

## 4. 이 프로젝트에서 시작하기

### 사전 요건

- Node.js **22.21.1** (`fe/.nvmrc`·`engines.node` 고정) — `fe/package.json` / `appUser`와 동일
- **pnpm 10.x** — 루트 `package.json`의 `packageManager`·`engines`와 맞출 것
- iOS 기기(또는 Android 기기)에 Expo Go 앱 설치
- PC와 기기가 **동일한 Wi-Fi** 연결

### 시작 명령어

```bash
# fe/ 루트에서
pnpm install       # 최초 1회
pnpm dev:app       # Metro (`appUser`의 `start`). 캐시 클리어는 `pnpm dev:app:clear`
```

터미널에 QR 코드가 출력된다.

- **iOS**: 기본 카메라 앱으로 QR 스캔 → Expo Go로 열기
- **Android**: Expo Go 앱 내 QR 스캔 탭 사용

### 환경 변수 (기본값)

Metro를 `pnpm dev:app`으로 시작하면 `app.config.js`의 기본값이 적용된다:

```
API_BASE_URL = https://eventflow-gw-dev.fingate.kr  (dev 서버)
```

로컬 mock 서버를 사용하려면 `fe/appUser/.env.local`을 생성한다:

```
API_BASE_URL=http://<내-PC-IP>:3001
```

Metro를 재시작해야 반영된다.

---

## 5. 이 프로젝트에서의 한계

이 프로젝트는 아래 라이브러리를 사용하며, 이들은 **Expo Go에서 동작하지 않는다**:

| 라이브러리 | 용도 | 영향 범위 |
|-----------|------|----------|
| `expo-secure-store` | 인증 토큰 저장 | 로그인 전체 |
| `@gorhom/bottom-sheet` | 바텀 시트 UI | 인증 Step 화면, 필터 등 |
| `expo-dev-client` | Dev Client 기반 | 전체 앱 구조 |

따라서 **로그인부터 모든 화면을 테스트하려면 Dev Build가 필요**하다.

Dev Build 생성 방법: [02-dev-build.md](./02-dev-build.md)
