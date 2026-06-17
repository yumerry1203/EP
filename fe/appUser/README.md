# moggoji (모꼬지)

행사 참가자용 모바일 앱입니다. (React Native + Expo)

> 패키지명 `appUser` · 모노레포 [README](../README.md) · **개발 상세 문서** [docs/](./docs/README.md)
>
> 이 README는 **사람을 위한 빠른 안내**(개요·실행·빌드)입니다. 구조·규약·컴포넌트 등 깊은 내용은 `docs/`(개발·AI 레퍼런스)에 있습니다.

## 주요 기능

- **TODAY (홈)** — 오늘의 행사 요약·빠른 접근
- **행사 목록/상세** — 참가 행사 목록, 일정·옵션 상세
- **알림** — 행사 관련 알림 수신·관리
- **내정보** — 프로필·비밀번호·소속 조직·설정·탈퇴
- **인증** — 로그인, 회원가입, 아이디/비밀번호 찾기, 초대 처리

## 기술 스택 (요약)

| 영역 | 사용 기술 |
|------|-----------|
| 코어 | React Native 0.83 · Expo SDK 55 · TypeScript 5.9 |
| 라우팅 | Expo Router (파일 기반) |
| 상태 | TanStack Query v5 (서버) · Zustand v5 (클라이언트) |
| 스타일 | NativeWind v4 + `@repo/design-token` |
| 폼 | React Hook Form + Zod |
| HTTP·저장소 | Axios(`@repo/api`) · AsyncStorage + SecureStore |
| 빌드 | EAS Build (development / preview / production) |

> 버전 등 상세: [docs/ARCHITECTURE.md §2](./docs/ARCHITECTURE.md). 공유 패키지(`@repo/api`·`@repo/design-token`·`@repo/common-code`·`@repo/icons`)는 모노레포 `fe/packages/`.

## 빠른 시작

### 사전 요구사항

- Node.js **22.21.1** (`fe/.nvmrc`·`engines` 고정) · pnpm **10.x**
- iOS 시뮬레이터(macOS) 또는 Android 에뮬레이터 / 실기기 + Dev Client

> 의존성 설치는 **반드시 `fe` 루트에서** (`pnpm install`). Dev Client 최초 설치 등 상세 셋업은 [docs/SETUP-GUIDE.md](./docs/SETUP-GUIDE.md).

### 설치 & 실행

```bash
# fe 루트에서
pnpm install        # workspace 전체 의존성
pnpm dev:app        # appUser Metro 시작 (캐시 클리어: pnpm dev:app:clear)
```

Metro 시작 후 터미널에서 `i`(iOS) 또는 `a`(Android) 키로 실행합니다. (Dev Client가 사전 설치돼 있어야 동작 — Expo Go 아님)

### 환경 변수

`app.config.js`의 `extra` 필드로 관리합니다.

| 변수 | 기본값 | 설명 |
|------|--------|------|
| `API_BASE_URL` | `https://eventflow-gw-dev.fingate.kr` | API 게이트웨이 URL (로컬은 `.env.local`로 덮어씀) |
| `EXPO_PUBLIC_APP_PLATFORM` | `app` | clientType (`extra.APP_PLATFORM`, 변경 금지) |
| `SYSTEM_CODE` | `MOGGOJI` | 시스템 코드 |

### 빌드 (EAS Build)

```bash
pnpm -F appUser build:dev    # development 프로파일
pnpm build:app:prod          # production 프로파일 (루트 별칭 유지)
pnpm -F appUser update       # OTA 업데이트 배포
```

> CI vs EAS·릴리즈·스토어 배포 상세: [docs/BUILD-AND-DEPLOY.md](./docs/BUILD-AND-DEPLOY.md) · [docs/APPUSER-STORE-AND-RELEASE.md](./docs/APPUSER-STORE-AND-RELEASE.md).

## 스크립트

| fe 루트 | 설명 | | appUser | 설명 |
|---------|------|---|---------|------|
| `pnpm dev:app` | Metro 시작 | | `start` / `start:clear` | Metro (캐시 클리어) |
| `pnpm -F appUser build:dev` | EAS dev 빌드 | | `build:dev` / `build:preview` / `build:prod` | EAS 빌드 |
| `pnpm test:app` | appUser 테스트 | | `type-check` / `lint` / `test` | 검증 |

## 폴더 구조 (요약)

```
app/          # Expo Router 라우팅 (진입점·라우트 파일)
src/
├── core/     # 플랫폼 추상화 (storage, deviceId)
├── features/ # 비즈니스 기능 (auth·event·today·myinfo·notification·invitation·onboarding)
├── entities/ # 도메인 모델 (strict read-only — event·notification·terms·user)
└── shared/   # 공통 코드 (ui·components·api·config·stores·hooks·lib)
```

- 의존성 방향: `app → features → entities → shared` (+ `core` 독립)
- **전체 파일 트리·레이어 규칙**: [docs/ARCHITECTURE.md §3~5](./docs/ARCHITECTURE.md)

## 핵심 규칙 (요약)

- `<Text>`는 **`variant` prop 필수** (className으로 fontSize 지정 금지)
- **dynamic class 금지** (`mt-${x}` ❌ → map / `cn()`)
- 리스트는 `AppList`, 바텀시트는 `AppBottomSheet`, 햅틱은 `haptic` 유틸
- API URL은 `buildApiUrl`(`@/shared/config/api`), API 함수는 `@repo/api/<module>` 직접 import
- **전체 컨벤션·금지 패턴**: [docs/CONVENTION.md](./docs/CONVENTION.md) · **컴포넌트 API**: [docs/COMPONENT-GUIDE.md](./docs/COMPONENT-GUIDE.md)

## 문서 안내

| 무엇을 하려면 | 문서 |
|---------------|------|
| 구조·레이어·인증 플로우 이해 | [ARCHITECTURE.md](./docs/ARCHITECTURE.md) |
| 코드 컨벤션·금지 패턴 | [CONVENTION.md](./docs/CONVENTION.md) |
| 공통 컴포넌트·디자인 토큰 | [COMPONENT-GUIDE.md](./docs/COMPONENT-GUIDE.md) |
| API 연동·폼·네비게이션 | [FRONTEND-DEVELOPMENT-GUIDE.md](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) |
| 폼 검증 (Zod + RHF) | [FORM_VALIDATION_GUIDE.md](./docs/FORM_VALIDATION_GUIDE.md) |
| 공통코드 사용 | [COMMON-CODE-GUIDE.md](./docs/COMMON-CODE-GUIDE.md) |
| 개발 환경 셋업 | [SETUP-GUIDE.md](./docs/SETUP-GUIDE.md) |
| 빌드·배포 | [BUILD-AND-DEPLOY.md](./docs/BUILD-AND-DEPLOY.md) · [expo/](./docs/expo/README.md) |
| 전체 문서 목록 | [docs/README.md](./docs/README.md) |

## 자주 하는 실수

- `Text`에 `variant` 누락 → fontFamily 미적용
- `className`으로 dynamic class 생성 → 빌드 시 제거됨
- URL 직접 조립 → `@/shared/config/api`의 `buildApiUrl` 사용
- 새 `@repo/api` 모듈 추가 시 `packages/api/package.json`의 `exports` 누락 → import 실패

## 라이선스

MIT License
