# appUser 스토어·계정·최초 배포 (moggoji / 모꼬지)

> 📘 **개발·AI 상세 레퍼런스** — 프로젝트 빠른 개요·실행은 [appUser/README.md](../README.md). 이 문서는 깊은 구조·규약 정본입니다.

> 정본: `fe/appUser/eas.json`, `app.config.js`.

> **위치**: `fe/appUser/docs/`. **담당**: 스토어 등록·라이선스 결제·EAS Submit·키 관리 등 **배포 리드**가 본다.  
> **일상 운영** (OTA, preview 채널, GitLab CI, `EXPO_TOKEN`): [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md)

---

## 1. 역할 분리

| 문서 | 대상 | 내용 |
|------|------|------|
| **본 문서** (`fe/appUser/docs/APPUSER-STORE-AND-RELEASE.md`) | 배포 리드·인프라 | 계정, 키, 스토어 콘솔, 최초 빌드/제출, 버전 정책, 에러 대응 |
| [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) | fe 기여 전원 | GitLab vs EAS, OTA, 릴리즈 흐름, EXPO_TOKEN, FAQ |

---

## 2. `eas.json` 구조 (정본: `fe/appUser/eas.json` — JSON 전문을 여기 복제하지 않는다)

`base` 프로파일 + `extends` 구조. `appVersionSource: "remote"`(빌드 번호 EAS 서버 관리 — `production` `autoIncrement: true`), `runtimeVersion: { policy: "appVersion" }`.

**프로파일 요약**:

| 프로파일 | 용도 | 배포 | API 서버 | 비고 |
|---------|------|------|----------|------|
| `base` | 공통 캐시·env (`SYSTEM_CODE`·`EXPO_PUBLIC_APP_PLATFORM=app`) | — | — | 직접 빌드 불가, extends 전용 |
| `development` | iOS 시뮬레이터 Dev Client | internal | dev (`eventflow-gw-dev`) | `ios.simulator: true` |
| `development:device` | 실기기 Dev Client | internal | dev (`eventflow-gw-dev`) | `ios.simulator: false` / `pnpm build:dev:device` |
| `preview` | QA·사내 배포 | internal | prod (`eventflow-gw`) | |
| `production` | 스토어 배포 | store | prod (`eventflow-gw`) | `autoIncrement: true` |

- **`submit.production.ios`**: App Store Connect API 키(`.p8`)로 자동 제출 설정됨 (`ascApiKeyPath`/`ascApiKeyId`/`ascApiKeyIssuerId` — 실제 값은 `eas.json`). `.p8` 본문은 `fe/.gitignore` 로 제외되며 경로만 커밋된다. Android는 `serviceAccountKeyPath`(`play-store-key.json`) + `track: internal`.
- **`appVersionSource: "remote"`**: **빌드 번호**(Android `versionCode`·iOS `buildNumber`)를 EAS 서버가 단일 출처로 관리하고, `production` 프로파일의 `autoIncrement: true` 가 EAS 빌드마다 자동 증가시킨다. 수동 bump 누락으로 인한 Play 거절을 방지한다.
  - **주의(자주 헷갈림)**: `appVersionSource` 는 **빌드 번호 출처만** 결정한다. **사용자에게 보이는 `version`**(`app.config.js` 의 `1.0.0`)과 `runtimeVersion: { policy: "appVersion" }` 은 이와 **무관하게** 항상 `version` 필드를 사용하므로, `local`/`remote` 어느 쪽이든 동일하게 동작한다(즉 `appVersion` 정책이 `local` 을 요구하지 않는다).
  - EAS 크레딧 소진 시 문서화된 **로컬 빌드 폴백**(`gradlew`/`xcodebuild`, [appUser/CLAUDE.md](../CLAUDE.md))은 EAS 원격 번호를 받지 않으므로 그 산출물은 **스토어 제출용이 아니다**(dev 검증 전용).

---

## 3. 버전 관리 규칙

| 항목 | 위치 | 규칙 |
|------|------|------|
| **사용자에게 보이는 버전** | `fe/appUser/app.config.js` → `version` (예: `1.0.0`) | **스토어 릴리즈마다** 팀이 직접 올린다 (semver 권장). `appVersionSource` 와 무관하게 항상 이 필드를 읽는다. `runtimeVersion: { policy: "appVersion" }` 도 이 값을 사용한다. |
| **Android `versionCode`** (정수) | **EAS 서버 (remote)** | `appVersionSource: "remote"` + `production` 프로파일 `autoIncrement: true` 로 **EAS 빌드마다 자동 증가**. `app.config.js` 에 `android.versionCode` 를 두지 않는다(원격이 단일 출처). |
| **iOS `buildNumber`** | **EAS 서버 (remote)** | 위와 동일하게 EAS 가 자동 관리. `app.config.js` 에 `ios.buildNumber` 를 두지 않는다. 자세한 내용은 [Expo App versions](https://docs.expo.dev/build-reference/app-versions/). |

**왜 remote 인가**: `local` 정책에서는 빌드 번호를 사람이 매번 `app.config.js` 에서 +1 해야 하고(함수형 dynamic config라 `autoIncrement` 가 값을 되써주지 못함), 깜빡하면 **같은 `versionCode` 로 Play 업로드 시 거절**(가장 흔한 실패)된다. `remote` + `autoIncrement` 는 이 수동 단계를 제거한다.

> 초기 빌드 번호를 명시적으로 지정하려면 `eas build:version:set` 으로 설정할 수 있다(미설정 시 1부터 시작).

---

## 4. 자격 증명이 어디에 있는지 (`eas.json` ≠ 라이선스)

| 항목 | 어디 |
|------|------|
| Apple·Google **유료 개발자 계정** | 각 콘솔 — `eas.json`에 넣지 않음 |
| Expo **프로젝트** | `app.config.js` `owner`, `extra.eas.projectId` |
| 빌드/제출 **설정·env** | `eas.json` |
| Android **Keystore** | `eas credentials` (EAS 보관 권장) |
| Apple **인증서·프로비저닝** | Apple Developer + EAS 생성/보관 |
| Play **서비스 계정 JSON** | 로컬 `fe/appUser/play-store-key.json` — `eas.json`에는 **경로만** |

`play-store-key.json` 은 **`fe/.gitignore`** 에 `**/play-store-key.json` 으로 제외됨.

Apple **App Store Connect API 키**는 이미 `submit.production.ios` 에 설정되어 있다(정본: `fe/appUser/eas.json`). `.p8` 본문은 저장소에 넣지 않고 로컬 경로만 커밋한다. 키를 교체할 때 채우는 값의 출처:

| 필드 | 값 | 출처 |
|------|-----|------|
| `ascApiKeyPath` | `./AuthKey_XXXXXXXXXX.p8` | `.p8` 파일 (로컬, gitignore) |
| `ascApiKeyId` | 파일명 `AuthKey_` 뒤의 Key ID | App Store Connect → 사용자 및 액세스 → 통합(키) |
| `ascApiKeyIssuerId` | 발급자 ID (UUID) | 같은 화면 상단 "발급자 ID" |

---

## 5. 최초 배포 체크리스트

### 공통

- [ ] `cd fe/appUser` — 모든 `eas` 명령은 이 디렉터리 기준
- [ ] `eas login`
- [ ] `eas project:info` — `app.config.js`의 `owner` / `extra.eas.projectId` 와 일치 확인

### Android

- [ ] Play Console 개발자 계정·앱 생성 — 패키지 **`kr.co.moggoji.app`** (`app.config.js` android.package 와 동일)
- [ ] `eas build --profile preview --platform android` 성공 → 내부 배포용 아티팩트
- [ ] `eas build --profile production --platform android` 성공 → `.aab` 등
- [ ] 서비스 계정 JSON 발급 → `play-store-key.json` 배치
- [ ] `eas submit --profile production --platform android` 또는 콘솔 수동 업로드

### iOS

- [ ] Apple Developer Program 활성
- [ ] Developer 포털에서 App ID(번들) **`kr.co.moggoji.app`** · 필요한 Capability
- [ ] App Store Connect 앱 레코드 생성
- [ ] `eas build --profile production --platform ios` 성공 → **IPA** / TestFlight
- [ ] `eas submit --platform ios` 또는 Transporter

### CI (OTA 자동화 시)

- [ ] `EXPO_TOKEN` — [BUILD-AND-DEPLOY §5](./BUILD-AND-DEPLOY.md#5-expo_token-발급-및-등록)

---

## 6. 스토어·채널 한눈에

번들 **`kr.co.moggoji.app`** (콘솔·코드 일치 필수). Android: preview APK → production AAB → Play. iOS: App ID·ASC·프로비저닝(EAS 위임). production OTA는 팀 정책 범위 안에서만.

**실행 형태**

| 상황 | 권장 |
|------|------|
| UI·로직 위주, **네이티브 추가 없음** | **Expo Go** + Metro (`pnpm dev:app`, fe/ 루트) |
| **네이티브 모듈**·플러그인·권한 변경 | **Dev Client** (`pnpm -F appUser build:dev` 시뮬레이터 / `pnpm -F appUser build:dev:device` 실기기) |
| **QA·사내 배포** | **preview** EAS 빌드 (`pnpm -F appUser build:preview`) |
| **스토어 제출** | **production** 빌드 + `eas submit` (`pnpm build:app:prod`) |

---

## 7. `app.config.js`·환경 주입 (이 레포)

**실제 코드는 `app.config.js`** — `app.json` 없이 standalone. Expo SDK는 `.env` / `.env.local` 자동 로드를 지원한다(버전별 세부는 공식 문서).

흐름 요약:

```
eas.json build.*.env  →  EAS 빌드 시 process.env 주입
         →  app.config.js 가 extra.API_BASE_URL 등으로 노출
         →  런타임은 Constants.expoConfig.extra 등으로 읽기
```

- **금지에 가까운 것**: 앱 코드에서 `process.env` 직접 신뢰(번들에 안 들어가는 경우). **`extra` 경로**를 쓴다.
- 로컬 Metro는 `.env` / `.env.local` — [SETUP-GUIDE](./SETUP-GUIDE.md) 참고.

---

## 8. EAS 실전 에러 대응

### iOS

| 증상 | 흔한 원인 | 조치 |
|------|-----------|------|
| Apple 팀에 속하지 않음 / 권한 | 초대·역할 | Developer → Admin/Agent 등 팀 정책 확인 |
| Provisioning profile 없음 | App ID 미등록·Capability 불일치 | developer.apple.com 에서 번들 ID·기능 정합 |
| Apple 인증 실패 | 2FA·세션 | `eas logout` → `eas login` |

### Android

| 증상 | 흔한 원인 | 조치 |
|------|-----------|------|
| Version code must be greater | 이전 스토어보다 작음 | `remote` + `autoIncrement` 라 보통 자동 해결. 강제로 맞춰야 하면 `eas build:version:set` 으로 원격 값 설정(`app.config.js` 에 `versionCode` 를 두지 않음) |
| Signed with the wrong key | Keystore 교체·분실 | **기존 키 복구** 또는 스토어 정책에 따른 예외 — 매우 심각 |

### EAS Update

| 증상 | 흔한 원인 | 조치 |
|------|-----------|------|
| 업데이트 반영 안 됨 | channel / runtimeVersion 불일치 | `eas update` 브랜치·`app.config.js` runtimeVersion 정책 확인 (`policy: "appVersion"`) |
| OTA 후 크래시 | 네이티브 변경을 OTA에 포함 | **새 `eas build`** 필요 |

### 빌드는 되는데 실행 시 API 오류

- `Constants.expoConfig?.extra` 로 `API_BASE_URL` 유무 확인 — 비어 있으면 env 주입 실패.

---

## 9. 운영 규칙 (OTA / 빌드 / 순서)

1. **OTA**: preview 채널은 비교적 자유 — **production**은 팀 정책(예: 긴급·버그픽스만).
2. **네이티브·플러그인·권한 변경** → 반드시 **새 `eas build`** (OTA 불가).
3. **권장 순서**: preview 빌드·QA → production 빌드 → 스토어 제출 → (필요 시) production OTA.

---

## 관련 링크

- [BUILD-AND-DEPLOY.md](./BUILD-AND-DEPLOY.md) — 팀 운영·OTA·CI
- [SETUP-GUIDE.md](./SETUP-GUIDE.md) — 로컬·EAS CLI
- [EAS Build](https://docs.expo.dev/build/introduction/) · [EAS Submit](https://docs.expo.dev/submit/introduction/) · [App versions](https://docs.expo.dev/build-reference/app-versions/)

