# appUser (moggoji/모꼬지) 빌드·배포 가이드

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> **대상**: 앱 빌드/배포 플로우를 이해하고 싶은 모든 개발자 (RN/Expo 초심자 포함)
> **선행 문서**: [SETUP-GUIDE.md §9 EAS 빌드](./SETUP-GUIDE.md#9-eas-빌드) — EAS CLI 설치·로그인·빌드 명령어

---

## 목차

1. [전체 아키텍처 — GitLab CI vs EAS](#1-전체-아키텍처--gitlab-ci-vs-eas)
2. [현재 상태](#2-현재-상태)
3. [스토어·계정·최초 배포 (리드)](./APPUSER-STORE-AND-RELEASE.md)
4. [릴리즈 워크플로우](#3-릴리즈-워크플로우)
5. [향후 — EAS Update CI 자동화](#4-향후--eas-update-ci-자동화)
6. [EXPO_TOKEN 발급 및 등록](#5-expo_token-발급-및-등록)
7. [테스트 전략](#6-테스트-전략)
8. [FAQ](#7-faq)

---

## 1. 전체 아키텍처 — GitLab CI vs EAS

appUser는 **React Native + Expo** 기반이므로 **웹 앱과는 완전히 다른 빌드·배포 파이프라인**을 사용한다.

```
┌─────────────────────────────────────────────────────────────┐
│  GitLab CI (.gitlab-ci.yml)                                  │
│  ─────────────────────────────────                           │
│  • verify_app 단계만 수행                                    │
│    - pnpm type-check                                     │
│    - pnpm lint                                           │
│    - pnpm test:run                                       │
│  • 네이티브 빌드(.ipa/.apk) ❌                                │
│  • 스토어 배포 ❌                                            │
└─────────────────────────────────────────────────────────────┘
                            │
                            │ 코드 품질 검증만
                            ▼
┌─────────────────────────────────────────────────────────────┐
│  EAS Build / EAS Update (Expo 클라우드)                      │
│  ─────────────────────────────────                           │
│  • eas build --profile development  → 개발용 Dev Client      │
│  • eas build --profile preview      → 내부 테스트용 빌드     │
│  • eas build --profile production   → 스토어 제출용 빌드     │
│  • eas update --branch preview      → OTA 업데이트 (JS만)    │
│  • eas submit --profile production  → Play Store / App Store │
└─────────────────────────────────────────────────────────────┘
```

### 왜 GitLab CI 에서 앱을 빌드하지 않나?

1. **RN 네이티브 빌드는 macOS(iOS) + Android SDK + JDK + Xcode가 필요** — 러너 준비 비용이 매우 크다.
2. **Expo/EAS가 표준 도구** — Expo 공식 가이드가 EAS Build를 권장하며, 업계 대부분의 RN 프로젝트가 이 방식을 사용한다 (또는 Bitrise/Codemagic 등 전용 모바일 CI).
3. **결과물이 OS/스토어에 종속적** — `.ipa`(iOS), `.apk`/`.aab`(Android), 서명 키 관리, Provisioning Profile 등 웹과 배포 산출물의 성격이 완전히 다르다.

### GitLab CI가 하는 일: "코드 품질 게이트"

MR/머지 시점에 **타입 에러 / Lint 위반 / 단위 테스트 실패**를 미리 차단한다. 웹과 동일한 Pre-merge check 역할만 수행한다.

### EAS가 하는 일: "네이티브 바이너리 + OTA 배포"

- **EAS Build**: 클라우드 가상 머신에서 `.ipa`/`.apk` 생성 (개발자 PC에서 직접 빌드하지 않아도 됨)
- **EAS Update**: JS/자산만 변경된 경우 스토어 재심사 없이 원격으로 즉시 업데이트 배포 (OTA)
- **EAS Submit**: Play Store / App Store에 자동 제출

---

## 2. 현재 상태

### 2.1 GitLab CI 구성

`fe/.gitlab-ci.yml`에 **`verify_app`** job 1개만 존재한다.

```yaml
verify_app:
  stage: build
  rules:
    - if: '$CI_COMMIT_BRANCH =~ /^(develop|main)$/'
      changes:
        - .gitlab-ci.yml
        - appUser/**/*
        - packages/**/*
        - package.json
        - pnpm-lock.yaml
        - pnpm-workspace.yaml
      when: on_success
  script:
    - pnpm --filter appUser run type-check
    - pnpm --filter appUser run lint
    - pnpm --filter appUser run test:run
```

**트리거 조건**: `develop` 또는 `main` 브랜치에 `appUser/**` 또는 `packages/**` 변경이 포함된 커밋이 푸시될 때.

**하는 일**: 타입 체크 + 린트 + 단위 테스트(Jest).

**하지 않는 일**: `.ipa`/`.apk` 빌드, 스토어 제출, OTA 배포.

### 2.2 EAS 구성

`fe/appUser/eas.json`에 `base` 프로파일 포함 5개 프로파일이 정의되어 있다. 자세한 내용은 [SETUP-GUIDE.md §9.4](./SETUP-GUIDE.md#94-easjson-환경별-설정).

| 프로파일 | 용도 | API 엔드포인트 | 배포 채널 |
|---------|------|---------------|----------|
| `base` | 공통 캐시·env 상속 베이스 | — | — |
| `development` | Dev Client — iOS 시뮬레이터 | dev | development |
| `development:device` | Dev Client — 실기기 | dev | development |
| `preview` | 내부 QA/사내 테스트 | prod | `preview` |
| `production` | 스토어 제출 | prod | `production` |

프로덕션 **iOS 스토어 제출**(`eas submit`)은 `eas.json`의 `submit.production.ios`에 App Store Connect API 키(`ascApiKeyPath`·`ascApiKeyId`·`ascApiKeyIssuerId`)로 이미 설정돼 있다. 키 교체 시 채우는 값의 출처는 [APPUSER-STORE-AND-RELEASE.md §4](./APPUSER-STORE-AND-RELEASE.md).

### 2.3 로컬 빌드 명령어

EAS CLI 전역 설치 후 ([SETUP-GUIDE.md §1.1](./SETUP-GUIDE.md#11-필수-소프트웨어-1)):

```bash
cd fe/appUser

pnpm build:dev          # eas build --profile development (iOS 시뮬레이터)
pnpm build:dev:device   # eas build --profile development:device (실기기)
pnpm build:preview      # eas build --profile preview
pnpm build:prod         # eas build --profile production
pnpm update             # eas update (OTA, 현재 채널에 푸시)
```

### 2.4 로컬 Android 릴리즈 빌드 (테스트 전용)

**Play/스토어 업로드는 EAS(`eas build` + `eas submit`)만 사용**한다. 이 로컬 빌드는 **release 설정(서명·OTA 등)을 기기에서 직접 검증**하기 위한 용도이며 — **Play 에는 올리지 않는다**. release 키로 서명해 EAS 빌드와 동작을 맞추려면 **같은 업로드 키(SHA1 `EF:CA:…:84:38`)** 를 쓴다. `versionCode` 는 EAS 가 remote 로 관리하므로 `app.config.js` 에 두지 않으며, 로컬 테스트 빌드는 기본값(1)로 충분하다. CNG라 `android/`는 매 prebuild 재생성되므로, 서명은 **config plugin(`plugins/with-android-signing.js`)이 prebuild마다 자동 주입**한다. 플러그인은 서명 값(키스토어 경로·비번·alias)을 **`appUser/keystore.properties`(우선) → 환경변수 `MOGGOJI_*`(폴백)** 순으로 읽고, 4개가 다 있을 때만 release 키로 서명한다(하나라도 없으면 debug 폴백 → NPE 대신 안전).

**최초 1회 (머신/개발자별)**
1. 툴체인: JDK 17 · Android SDK · **NDK 27.x · CMake 3.22.1** (Android Studio SDK Manager). 점검 `npx expo-doctor`.
2. 키스토어 파일 `.jks`: `eas credentials -p android` → Keystore → **Download** (또는 팀에서 안전 채널로 수령). `*.jks`는 gitignore됨.
3. **`appUser/keystore.properties` 생성** (gitignore됨 · prebuild에도 안 지워짐). gradle이 매 빌드 자동으로 읽으므로 이후 export·source 불필요:
   ```properties
   MOGGOJI_STORE_FILE=/abs/path/본인-keystore.jks   # ← 본인 PC의 .jks 절대경로
   MOGGOJI_KEY_ALIAS=...
   MOGGOJI_STORE_PASSWORD=...
   MOGGOJI_KEY_PASSWORD=...
   ```
   > 비번 4개 값은 `eas credentials` 다운로드 시 받는 credentials 파일에 있다. ⚠️ `keystore.properties`·`.jks`는 git/슬랙 평문 공유 금지 — 1Password 등 안전 채널. 팀원에게 `keystore.properties`를 그대로 줄 땐 **`MOGGOJI_STORE_FILE` 경로 줄은 각자 자기 PC 경로로 수정**해야 한다.

**빌드 (매 업로드)** — 최초 1회 셋업 후엔 환경변수 설정 없이 이 두 단계뿐:
```bash
cd fe/appUser
npx expo prebuild --clean --platform android         # 서명·updates.url 적용
cd android && ./gradlew bundleRelease

# 서명 검증 — EF:CA:…:84:38 나와야 함
keytool -printcert -jarfile app/build/outputs/bundle/release/app-release.aab | grep -i SHA1
```
산출물 `android/app/build/outputs/bundle/release/app-release.aab` → **로컬 테스트 검증용** (bundletool 로 apks 변환 후 설치, 또는 `./gradlew assembleRelease` 로 apk 빌드해 `adb install`). **Play 업로드는 EAS `eas submit` 으로만.**

**트러블슈팅**
- `GLOB mismatch … codegen/jni … not an existing directory` / `ninja: rebuilding build.ninja failed` → stale `.cxx`. **`./gradlew clean` 금지**(같은 stale glob을 건드려 더 깨짐). `rm -rf android/app/.cxx android/app/build && npx expo prebuild --clean -p android` 후 재빌드.
- SHA1이 `5E:8F…`(debug) 또는 `signReleaseBundle … NullPointerException` → `keystore.properties`가 없거나 4개 값 중 일부 누락 → debug 폴백/서명 실패. 파일 4줄·경로 확인.
- `signReleaseBundle … storeFile '…jks' doesn't exist` → `MOGGOJI_STORE_FILE` 경로가 실제 파일과 다름(끝 공백·개행·타 PC 경로 주의). 동일 키 사본을 `appUser/` 안에 두고 절대경로로 가리키면 안정적.

**주의** — 스토어 `versionCode` 는 **EAS 가 remote 로 단독 관리**한다(`appVersionSource: "remote"` + `autoIncrement`). 로컬 테스트 빌드는 스토어에 안 올리므로 versionCode 가 무관하며(기본 1), 카운터 충돌 걱정도 없다. **iOS는 별개** — keystore가 아닌 Apple 인증서+프로파일 기반이라 이 플러그인 무관, `eas credentials -p ios` + Xcode Archive 또는 `eas build -p ios` (내부테스트도 TestFlight로 별개).

## 2.5 스토어·계정·최초 배포 (별도 문서)

Google Play / Apple Developer **등록·라이선스·EAS 빌드·제출·바이너리·`eas.json` 전문·버전 정책·실전 에러 대응**은 **`appUser/docs/`** 에 별도 문서로 분리했다. 스토어·키를 담당하는 리드가 본다. **fe를 클론하는 모든 개발자에게 필수는 아니다.**

→ **[APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md)**

일상 **OTA·preview·CI·EXPO_TOKEN**은 아래 §3 이후와 동일하다.

---

## 3. 릴리즈 워크플로우

### 3.1 개발 일상 (매일)

```
작업 → 로컬 실행(pnpm start) → 커밋 → 푸시 → GitLab CI verify_app 통과 → MR 리뷰 → develop 병합
```

EAS 빌드 없이 **Metro dev server + Dev Client**로 로컬에서 바로 테스트한다.

### 3.2 내부 테스트 배포 (주/스프린트 단위)

**네이티브 변경 없음 (대부분의 경우)** — OTA로 빠르게 배포:

```bash
cd fe/appUser
pnpm update
# 기존 preview 채널에 설치된 앱이 다음 실행 시 자동 갱신
```

**네이티브 변경 있음 (native 모듈 추가 / `app.config.js` plugins 변경 등)** — 새 빌드 필요:

```bash
pnpm build:preview
# EAS 클라우드 빌드 → 완료 시 Slack/이메일로 .apk/.ipa 링크 전달
# 테스터 기기에 설치
```

> **네이티브 변경의 예**: `expo install` 로 네이티브 모듈 추가, `app.config.js` plugins 수정, iOS/Android 권한 변경, 앱 아이콘/스플래시 변경 등.

### 3.3 스토어 배포 (릴리즈)

```bash
cd fe/appUser

# 1. Production 빌드 생성
pnpm build:prod

# 2. 스토어 제출 (EAS Submit 사용 시)
eas submit --profile production
# 또는 Expo Dashboard에서 수동 다운로드 후 Play Console / App Store Connect 업로드
```

<a id="hot-fix-ota"></a>

### 3.4 긴급 패치 (Hot Fix)

JS 코드만 수정한 긴급 패치는 **스토어 재심사 없이** OTA로 배포한다:

```bash
pnpm update --branch production
# production 채널에 있는 모든 앱이 다음 실행 시 자동 갱신
```

> **OTA의 한계**: 네이티브 코드/설정 변경은 OTA로 불가능하다. 반드시 새 빌드 후 스토어 재배포.

---

## 4. 향후 — EAS Update CI 자동화

현재는 OTA 배포를 로컬에서 수동으로 실행한다. 필요 시 GitLab CI가 **`eas update`를 호출**하도록 아래 플로우·job 예시를 적용할 수 있다.

### 4.1 목표 플로우

```
develop 브랜치 푸시
    ↓
verify_app (type-check/lint/test) 통과
    ↓
[수동 트리거] eas_update_preview job 실행
    ↓
GitLab 러너에서 `eas update --branch preview` 자동 실행
    ↓
테스터 기기 다음 실행 시 최신 JS 반영
```

### 4.2 선행 작업 (체크리스트)

- [ ] Expo 계정 준비 (팀원 누구든 Owner 권한)
- [ ] **EXPO_TOKEN 발급** → GitLab CI 환경변수 등록 ([§5 참조](#5-expo_token-발급-및-등록))
- [ ] `fe/.gitlab-ci.yml`에 `eas_update_preview` job 추가 (아래 예시)
- [ ] 테스트: `preview` 채널에 설치된 Dev Client가 자동 갱신되는지 확인
- [ ] `main` 브랜치용 `eas_update_production` job 추가 (manual + 승인자 필수)

### 4.3 예시 CI Job

```yaml
eas_update_preview:
  stage: deploy
  needs:
    - job: verify_app
      artifacts: false
  rules:
    - if: '$CI_COMMIT_BRANCH == "develop"'
      changes:
        - appUser/**/*
        - packages/**/*
      when: manual      # 수동 트리거 — 불필요한 배포 방지
    - when: never
  variables:
    EXPO_TOKEN: $EXPO_TOKEN  # GitLab CI/CD Variables에서 주입 (Masked + Protected)
  script:
    - cd appUser
    - npx eas-cli@18 update --branch preview --message "Auto update from develop@${CI_COMMIT_SHORT_SHA}"
  environment:
    name: preview/appUser
```

**핵심 포인트**:
- `npx eas-cli@18` — 러너에 전역 설치 없이 일회성 사용 (러너에 eas-cli를 미리 설치해두면 더 빠름)
- `EXPO_TOKEN` — 러너가 Expo 계정에 로그인하는 대체 수단 (CI에서는 `eas login` 인터랙티브 불가)
- `when: manual` — 자동 배포보다 수동 트리거가 안전 (테스트 배포를 의도적으로 제어)

### 4.4 CI에서 다루지 않을 것

- **네이티브 빌드 자동화** (`eas build` CI 호출) — 빌드 시간이 길고(15~30분), 크레딧/비용 소모가 크며, 일일 개발과 무관. 별도 필요성이 생기면 별도 플랜으로 검토.
- **스토어 자동 제출** (`eas submit` CI 호출) — 릴리즈는 수동 검증이 필수. Dashboard/로컬에서 명시적으로 실행.

---

## 5. EXPO_TOKEN 발급 및 등록

`eas-cli`가 CI 러너(비대화형 환경)에서 Expo 계정을 인증하는 방법은 **Access Token** 뿐이다.

### 5.1 Expo Dashboard에서 토큰 발급

**권장 방식: Robot 계정 (Organization 전용)**

CI/CD 에서는 개인 Access Token 대신 **Robot 계정**을 사용하는 것이 업계 표준이다. 팀원 이동/퇴사와 무관하게 CI가 계속 동작하고, 최소 권한(Developer)만 부여할 수 있다.

1. **로그인**: [https://expo.dev](https://expo.dev) 접속 → Organization 계정으로 로그인
2. Organization 페이지 → **Members** → **Robots** 탭 → **Create Robot**
3. 입력:
   - **Name**: `ci-appUser` 또는 `gitlab-ci` (용도 식별)
   - **Role**: **Developer** (EAS Update/Build에 충분, 최소 권한)
4. **Create Robot** 클릭
5. 생성된 Robot 상세 페이지 → **Create token** → Access Token 발급
6. **⚠️ 토큰은 이때 딱 한 번만 표시된다.** 즉시 복사해서 비밀번호 관리자/1Password 등에 보관.

> **공식 문서**: [Robot Users and Access Tokens](https://docs.expo.dev/accounts/programmatic-access/)

**대안: Personal Access Token (개인 계정, 비권장)**

Organization이 없는 경우에만 개인 계정에서 발급. `Settings → Access Tokens → Create Token`. 발급자 퇴사 시 CI 중단 위험이 있으므로 가급적 Robot 사용을 권장.

### 5.2 GitLab CI/CD 환경 변수에 등록

**등록 위치 (운영 정책에 따라 선택)**:

| 레벨 | 대상 | 특징 |
|------|------|------|
| **Group-level** | `ef` 상위 그룹 Settings → CI/CD → Variables | ✅ **권장** — ef 하위 모든 프로젝트(fe/backend 등)에 상속, 중앙 관리 용이 |
| Project-level | `fe` 프로젝트 Settings → CI/CD → Variables | fe 전용 토큰만 관리할 때 |

본 프로젝트는 서버·프론트가 `ef` 상위 그룹 아래 함께 관리되므로 **Group-level에 등록**한다.

1. GitLab에서 해당 **Group** (또는 Project) → **Settings** → **CI/CD** → **Variables** 섹션 열기
2. **Add variable** 클릭
3. 입력:
   - **Key**: `EXPO_TOKEN`
   - **Value**: (위에서 복사한 토큰 붙여넣기)
   - **Type**: `Variable`
   - **Environment scope**: `All` (또는 특정 environment로 제한)
   - **Protect variable**: ✅ 체크 (protected branch에서만 노출 — main/develop 등)
   - **Mask variable**: ✅ 체크 (로그에서 토큰 값이 `***`로 가려짐)
   - **Expand variable reference**: ❌ 해제
4. **Add variable** 저장

> **Group-level 등록 시 주의**: `fe` 프로젝트의 **Settings → Repository → Protected branches**에 `develop`, `main`이 등록되어 있어야 Protect variable 플래그가 정상 동작한다. Group Maintainer 이상 권한자만 편집 가능.

### 5.3 토큰 사용 확인

아래 예시는 위와 같은 CI job에서 `EXPO_TOKEN`을 주입했을 때의 확인용이다.

```yaml
variables:
  EXPO_TOKEN: $EXPO_TOKEN  # GitLab Variables에서 자동 주입
script:
  - eas whoami  # 로그인 상태 확인 — 토큰이 유효하면 Expo username 출력
  - eas update --branch preview
```

### 5.4 토큰 관리 베스트 프랙티스

- **토큰은 절대 코드/저장소에 커밋하지 않는다** — `.env`, `.env.local` 등 모두 금지. GitLab CI Variables만 사용.
- **주기적 갱신** — 6개월~1년 단위로 재발급 권장
- **권한 최소화** — 개인 계정보다는 **Organization 계정**에서 CI 전용 토큰을 발급하면 팀원 이동/퇴사 영향을 줄일 수 있다
- **유출 의심 시 즉시 Revoke** — Expo Dashboard → Access Tokens → 해당 토큰 삭제

---

## 6. 테스트 전략

RN/Expo 앱은 **웹보다 테스트 매트릭스가 훨씬 복잡하다** (OS별/기기별/스토어별). 현재 프로젝트와 업계 표준을 정리한다.

### 6.1 테스트 계층별 역할

| 계층 | 도구 | 목적 | 현재 상태 |
|------|------|------|----------|
| **Unit 테스트** | Jest | 유틸 함수, hook, 비즈니스 로직 | ✅ `pnpm test:run` |
| **컴포넌트 테스트** | React Testing Library + jest-expo | UI 렌더링, props 반응, 이벤트 | ⚠️ 필요 시 도입 |
| **E2E 테스트** | Detox (JS) / Maestro (YAML) | 실제 기기에서 플로우 검증 | ❌ 미도입 (향후 검토) |
| **수동 QA** | 실기기 테스트 | 시각적/UX 최종 확인 | ✅ 사내 Preview 빌드 |
| **Crash Reporting** | Firebase Crashlytics 등 | 운영 중 크래시/오류 수집 | ❌ 필요 시 도입 |

### 6.2 현재 권장 워크플로우

1. **개발 중**: 로컬 `pnpm start` + Jest 단위 테스트
2. **MR 전**: GitLab CI `verify_app` 자동 실행 (타입/린트/Jest)
3. **기능 완료**: EAS Preview 빌드 → 실기기에서 수동 QA
4. **릴리즈 전**: EAS Production 빌드 → 스테이지에서 최종 수동 QA
5. **운영 중**: 크래시/오류 모니터링 (도구 미도입 — 필요 시 검토)

### 6.3 E2E 자동화가 필요해지는 시점

- 로그인/회원가입 같은 **핵심 크리티컬 플로우**가 자주 깨짐
- 팀 규모 확대로 수동 QA 커버리지 확보가 어려움
- 주요 릴리즈마다 리그레션 테스트 시간이 급증

→ 위 조건 해당 시 Detox 또는 Maestro 도입 검토. Maestro가 YAML 기반으로 진입 장벽이 낮아 RN 프로젝트에서 점유율 상승 중.

---

## 7. FAQ

### Q1. 왜 appUser는 웹처럼 `build_app_develop` / `deploy_app_develop` 같은 CI job이 없나?

A. RN 앱의 바이너리 빌드·스토어 배포는 **EAS**가 담당한다. 모노레포 CI(appUser job)는 `verify_app` 등 **코드 품질(린트·타입 등)** 게이트로 두고, 릴리즈 바이너리는 EAS/EAS Dashboard 플로우를 따른다.

### Q2. "개발빌드"는 어떻게 만드나? 로컬에서만 돌리는 건가?

A. 두 가지 옵션이 있다.

1. **Metro dev server + Dev Client** — 일일 개발용. `pnpm start` 한 번이면 끝.
2. **EAS Development Build** (`pnpm build:dev`) — 네이티브 모듈이 추가된 경우 한 번만 빌드해서 Dev Client 재설치. 이후 JS 변경은 Metro로 핫리로드.

즉, **"개발 중에는 Metro로 실시간 작업"** → **"네이티브 변경 시만 EAS Dev Build 재생성"** 이 일반적이다.

### Q3. 내부 테스터에게 앱을 어떻게 배포하나?

A. `pnpm build:preview`로 빌드 → EAS Dashboard에서 `.apk`/`.ipa` 링크 복사 → Slack/이메일로 전달 → 테스터 기기에서 설치. 이후 JS 변경은 `pnpm update`로 OTA 배포.

### Q4. EAS Build 비용이 드나?

A. Expo Free tier는 월 30회 빌드 크레딧 제공. 팀 규모가 크면 **Production/Priority** 플랜 구독이 일반적. 자세한 내용: [Expo Pricing](https://expo.dev/pricing).

### Q5. Expo 없이 순수 React Native로 빌드할 수는 없나?

A. 가능하지만 **이 프로젝트는 Expo SDK 55 기반**이므로 전환하려면 expo eject + 네이티브 프로젝트 관리가 필요하다. 현재 정책은 **Expo Managed Workflow 유지**다.

### Q6. 웹 배포처럼 `deploy_app_develop`을 다시 만들면 안 되나?

A. 만들 수는 있지만 네이티브 빌드 시간(15~30분) + macOS 러너 비용 + 스토어 서명 키 관리를 고려하면 **투자 대비 효용이 낮다**. 대신 **`eas update`(OTA) 자동화**를 CI에 추가하는 편이 현실적이다.

### Q7. appUser도 `verify_app`에 실패하면 머지 못 하나?

A. Yes. `develop`/`main` 브랜치에 `appUser/**` 또는 `packages/**` 변경이 있으면 `verify_app`이 자동 실행되고, 실패 시 MR이 빨간 체크로 표시된다.

<a id="faq-q8-store-credentials"></a>

### Q8. Google Play 서비스 계정 JSON · Apple 제출(EAS Submit)은 어디에 두나?

A. **경로·자격 증명 표·`eas.json` 전문·iOS Submit 예시 JSON**은 [APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md) §2·§4·§5를 본다.

요약: Android 서비스 계정 JSON은 **`fe/appUser/play-store-key.json`** (`fe/.gitignore`의 `**/play-store-key.json`으로 커밋 제외). iOS `.p8`·API 키는 저장소에 넣지 않는다. 처음에는 `eas submit --platform ios` 대화형으로도 제출 가능하다.

---

## 관련 문서

- **[APPUSER-STORE-AND-RELEASE.md](./APPUSER-STORE-AND-RELEASE.md)** — 스토어·계정·키·최초 배포·`eas.json` 전문·버전 정책·EAS 실전 에러
- **[SETUP-GUIDE.md](./SETUP-GUIDE.md)** — 개발 환경 구축, EAS CLI 설치, 빌드 명령어 상세
- **[ARCHITECTURE.md](./ARCHITECTURE.md)** — Light FSD, 라우팅, 인증
- **[FRONTEND-DEVELOPMENT-GUIDE.md](./FRONTEND-DEVELOPMENT-GUIDE.md)** — 개발 규약, API, 폼, 네비게이션
- **[Expo EAS Build 공식 문서](https://docs.expo.dev/build/introduction/)**
- **[Expo EAS Update 공식 문서](https://docs.expo.dev/eas-update/introduction/)**
- **[Expo Access Tokens](https://docs.expo.dev/accounts/programmatic-access/)**
