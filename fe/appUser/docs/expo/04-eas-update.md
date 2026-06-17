# EAS Update (OTA 업데이트) 가이드

> 대상: 앱스토어 심사 없이 빠르게 JS 업데이트를 배포하려는 팀원

---

## 목차

1. [OTA란?](#1-ota란)
2. [OTA로 가능한 것 vs 불가능한 것](#2-ota로-가능한-것-vs-불가능한-것)
3. [이 프로젝트 채널 구조](#3-이-프로젝트-채널-구조)
4. [runtimeVersion 정책 이해](#4-runtimeversion-정책-이해)
5. [OTA 배포 방법](#5-ota-배포-방법)
6. [GitLab CI 자동화 (향후)](#6-gitlab-ci-자동화-향후)
7. [OTA 주의사항](#7-ota-주의사항)
8. [OTA 배포 확인 및 롤백](#8-ota-배포-확인-및-롤백)

---

## 1. OTA란?

OTA(Over-The-Air)는 **앱스토어 심사 없이 JS 번들만 업데이트하는 방법**이다.

일반적인 앱 업데이트 흐름:
```
코드 변경 → 네이티브 빌드 → 스토어 심사(iOS 1~3일) → 사용자 업데이트
```

OTA 업데이트 흐름:
```
JS 코드 변경 → eas update 명령어 → 사용자가 다음 앱 실행 시 즉시 반영
```

EAS Update는 `expo-updates` 패키지를 통해 동작한다. 앱 실행 시 서버에서 새 번들이 있는지 확인하고, 있으면 다운로드 후 다음 실행부터 적용한다.

---

## 2. OTA로 가능한 것 vs 불가능한 것

### OTA로 가능한 것 (JS/자산만 변경)

| 변경 내용 | 가능 여부 |
|----------|---------|
| UI 레이아웃, 스타일 수정 | 가능 |
| API 호출 로직, 비즈니스 로직 수정 | 가능 |
| 텍스트, 번역, 문구 수정 | 가능 |
| 버그 픽스 (JS 코드) | 가능 |
| JS로 require하는 이미지 교체 | 가능 |

### OTA로 불가능한 것 (새 빌드 필요)

| 변경 내용 | 이유 |
|----------|------|
| 새 네이티브 모듈 추가 (`expo install`) | 네이티브 링크 필요 |
| `app.config.js` plugins 변경 | 네이티브 설정 변경 |
| iOS 권한(ex: 카메라, 위치) 추가 | `Info.plist` 변경 |
| 앱 아이콘, 스플래시 이미지 변경 | 네이티브 에셋 |
| app version 변경 (`1.0.0` → `1.1.0`) | runtimeVersion 변경으로 기존 빌드와 호환 불일치 |
| Expo SDK 업그레이드 | 전체 네이티브 재빌드 |

---

## 3. 이 프로젝트 채널 구조

| 채널 | 용도 | 연결된 프로파일 | 서버 |
|------|------|--------------|------|
| `development` | 개발팀 Dev Build | development, development:device | dev |
| `preview` | QA팀 내부 테스트 | preview | prod |
| `production` | 스토어 배포 사용자 | production | prod |

채널은 `eas.json` 각 프로파일의 `channel` 필드로 정의된다. OTA 배포 시 `--channel` 옵션으로 타겟 채널을 지정한다.

---

## 4. runtimeVersion 정책 이해

`fe/appUser/app.config.js`:

```javascript
runtimeVersion: { policy: 'appVersion' }
```

이 정책의 핵심: **앱 버전(version 필드)이 같아야만 OTA가 적용된다.**

```
앱 스토어 배포본: version = "1.0.0"  →  runtimeVersion = "1.0.0"
OTA 번들:                             →  runtimeVersion = "1.0.0"
→ 일치. 사용자에게 OTA 적용됨.

앱 스토어 신규 배포본: version = "1.1.0"  →  runtimeVersion = "1.1.0"
이전 OTA 번들:                            →  runtimeVersion = "1.0.0"
→ 불일치. 이전 사용자에게는 이 OTA 적용 안 됨.
```

**실무 적용 규칙**:
- 순수 JS 버그 픽스: `app.config.js`의 `version` 유지 + `eas update` → 모든 v1.0.0 사용자에게 적용
- 네이티브 변경 또는 기능 추가: `version`을 `1.1.0`으로 올리고 새 스토어 빌드 제출

---

## 5. OTA 배포 방법

```bash
cd fe/appUser
```

### development 채널 (개발팀 Dev Build)

```bash
eas update --channel development --message "핫픽스: 로그인 버그 수정"
```

### preview 채널 (QA팀 내부 테스트)

```bash
eas update --channel preview --message "v1.0.1 QA 배포"
```

### production 채널 (스토어 배포 사용자)

```bash
eas update --channel production --message "v1.0.1 긴급 패치: 결제 버그 수정"
```

**메시지 작성 권장 형식**: `v버전 간략한 변경 내용` — EAS 대시보드에서 배포별로 식별하기 쉽게.

### 특정 플랫폼만 배포

```bash
# iOS만
eas update --channel production --platform ios --message "iOS 전용 패치"

# Android만
eas update --channel production --platform android --message "Android 전용 패치"
```

---

## 6. GitLab CI 자동화 (향후)

> [`fe/.gitlab-ci.yml`](../../../.gitlab-ci.yml) 기준 현재는 `verify_app`(tsc/lint/test)만 있다. **`eas update` 자동 잡은 없음.** 아래는 도입 시 참고용 예시다.

현재는 OTA 배포를 **로컬에서 수동**으로 실행한다.

GitLab CI가 자동으로 `eas update`를 호출하도록 설정할 때 `EXPO_TOKEN` 등록이 필요하다.

`EXPO_TOKEN` 발급 및 등록 방법: [08-credentials.md](./08-credentials.md#expo_token-발급-및-gitlab-등록)

CI job 예시:

```yaml
eas_update_preview:
  stage: deploy
  needs: [verify_app]
  rules:
    - if: '$CI_COMMIT_BRANCH == "develop"'
      changes: [appUser/**/*, packages/**/*]
      when: manual
  variables:
    EXPO_TOKEN: $EXPO_TOKEN
  script:
    - cd appUser
    - npx eas-cli@18 update --channel preview
        --message "Auto: develop@${CI_COMMIT_SHORT_SHA}"
```

자세한 CI 구성: [BUILD-AND-DEPLOY.md](../BUILD-AND-DEPLOY.md) — 문서 내 앵커가 바뀌었을 수 있으니 목차에서 OTA/GitLab 관련 절 검색.

---

## 7. OTA 주의사항

### 반드시 새 빌드가 필요한 경우 (OTA 무시)

다음 변경 사항이 있을 때 OTA만 배포하면 **앱이 크래시**하거나 **새 기능이 동작하지 않을 수 있다**:

- `app.config.js` plugins 배열 변경
- 네이티브 모듈 추가/삭제 (`expo install`)
- `app.config.js` 권한(permissions) 변경
- `expo-updates` 설정 변경

이런 변경이 있으면 `eas update` 전에 반드시 `eas build`로 새 네이티브 빌드를 먼저 배포하라.

### OTA 적용 타이밍

사용자가 앱을 실행하면:
1. 백그라운드에서 새 번들 확인
2. 새 번들 다운로드 (있는 경우)
3. **다음 앱 실행 시** 새 번들 적용

따라서 OTA를 배포해도 사용자는 **즉시** 업데이트되지 않는다. 다음 실행 시 반영된다.

---

## 8. OTA 배포 확인 및 롤백

### 배포 목록 확인

```bash
cd fe/appUser
eas update:list
```

또는 EAS 대시보드:
https://expo.dev/accounts/fingate-platform/projects/moggoji/updates

### 롤백

문제가 생긴 OTA를 롤백하려면:

```bash
# 내장 번들로 롤백 (설치 당시 포함된 번들로 복원)
eas update:roll-back-to-embedded --channel production
```

또는 이전 정상 OTA 번들로 재배포:

```bash
# 이전 정상 커밋에서 다시 eas update 실행
git checkout <정상-커밋-hash>
eas update --channel production --message "롤백: 이전 안정 버전으로 복원"
```
