# Moggoji 관리자

기업 행사 운영 플랫폼의 관리자 웹입니다.

> **패키지명** `webAdmin` (`package.json`) · 모노레포 [../README.md](../README.md) · **이 앱 문서** [docs/README.md](./docs/README.md)

## 프로젝트 개요

행사 관리, 회사·조직·구성원 관리, 교통·객실·단체복 배정 등 Moggoji 플랫폼의 관리자 기능을 제공합니다.

### 주요 기능

- **행사 관리**: 행사 생성·수정·일정·옵션·단체복·객실·교통 배정
- **회사 관리**: 회사 정보, 그룹, 조직, HR 코드 관리
- **참가자 관리**: 구성원 초대·권한·참가 상태 관리
- **PII 마스킹 해제**: 역할 기반(O/R/A/P) 10분 TTL 임시 해제 (SMS MU 인증)
- **알림**: REST 목록 + SSE(`POST /sys/v1/sse/connect`, `mergeWithLogoutAbort` + `enabled`) — 로그아웃 시 전역 Abort와 effect cleanup으로 연결 종료

## 기술 스택

### Core

- **React 19**: UI 라이브러리 (`package.json` 기준)
- **TypeScript**: 타입 안정성
- **Vite**: 빌드 도구

### Routing & State

- **TanStack Router**: 타입 안전 라우팅
- **TanStack Query**: 서버 상태 관리
- **Zustand**: 클라이언트 상태 관리

### Styling

- **Tailwind CSS**: 유틸리티 기반 CSS
- **shadcn/ui**: UI 컴포넌트 라이브러리
- **Lucide React**: 아이콘
- **TanStack Table**: 데이터 그리드 컴포넌트 (DataGrid, 컬럼 고정·정렬·페이지네이션·행 선택 지원)

### Architecture

- **Feature-Sliced Design (FSD)**: 아키텍처 방법론

## 아키텍처

본 프로젝트는 **Feature-Sliced Design** 아키텍처를 채택하였습니다.

### 레이어 구조

```
src/
├── app/          # 애플리케이션 초기화
├── routes/       # 라우팅 및 페이지
├── widgets/      # 복합 UI 블록
├── features/     # 비즈니스 기능 (write/actions)
├── entities/     # 비즈니스 엔티티 (read-only)
└── shared/       # 재사용 가능한 코드
```

### 핵심 원칙

1. **레이어별 책임 분리**
   - `entities`: 데이터 조회만 (read-only)
   - `features`: 데이터 변경 및 비즈니스 로직 (write/actions)

2. **단방향 의존성**
   - 상위 레이어만 하위 레이어 참조 가능
   - `app` → `widgets` → `features` → `entities` → `shared`

3. **UI 컴포넌트 분리**
   - `shared/ui`: 스타일(styles/) + 순수 컴포넌트(.tsx)만. 전용 유틸·상수는 해당 파일 안에 둠. 여러 컴포넌트 공용 로직·훅은 shared/lib·shared/hooks에 둠 (shared/ui 안에는 lib 폴더 없음)
   - `shared/components`: 로직 포함 컴포넌트 (도메인 독립적)
   - `entities/*/ui`: 데이터 표시 컴포넌트 (읽기 전용, 도메인 특화)
   - `features/*/ui`: 비즈니스 로직 포함 컴포넌트 (도메인 특화)

자세한 내용은 [아키텍처 문서](./docs/ARCHITECTURE.md)를 참고하세요.

## 프로젝트 구조

> 도메인별·파일 단위 트리는 [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md)가 최신이다. 아래는 `src/` 요약.

```
src/
├── app/              # api/setup.ts (setupApi), providers(AuthInit, Query, CommonCode, Notification…), router/guards
├── routes/
│   ├── auth/         # 로그인·회원가입·약관 재동의·회사 선택 등
│   ├── error/        # 403, 404
│   └── _authenticated/
│       ├── company/  # list, detail, orgnz/, group/, hrCode/
│       ├── event/    # list, schedule/, member/, transport/, room/
│       └── mypage/, support/
├── widgets/          # 레이아웃·헤더·사이드바
├── features/         # 훅·UI — HTTP는 `@repo/api/*` 모듈 함수 직접 호출 (내부 apiPost 헬퍼)
├── entities/         # 조회·타입·캐시
└── shared/           # config, ui, components(DataGrid 등), lib/validation/, hooks
```

인증 API는 `features/auth/api/` 전용 레이어가 아니라 **`@repo/api/auth`·`terms`·`signup` 등**을 직접 호출한다.

## API 구조

### Gateway 패턴

모든 API는 Gateway를 통해 접근하며, URL 패턴은 다음과 같습니다:

```
/{clientType}/{version}/{endpoint}
```

**예시**:
- `/web/v1/login`
- `/web/v1/mypage/updProfile`
- `/web/v1/signup/insSmsAuth`

**구현**:
- `shared/config/api.ts`의 `buildApiUrl()` 함수 사용
- `API_CONFIG.CLIENT_TYPE`: `'web'` (고정)
- `API_CONFIG.VERSION`: `'v1'` (고정)

### API 분리 전략

- **공통**: 대부분의 엔드포인트는 **`@repo/api` 패키지**(`fe/packages/api`)의 모듈 함수로 호출하고, URL은 `shared/config/api.ts`의 `buildApiUrl` 등으로 조합한다.
- **entities / features**: 일부 도메인은 `entities/*/…`·`features/*/…`에서 래핑하거나, 훅에서 `@repo/api`를 직접 import한다. 과거 문서의 `*.api.ts` 네이밍은 일부 도메인에만 해당한다.

### 행사 등록·수정 요청 필드 (webAdmin 구현)

- 타입 정의는 `@repo/api`의 `InsertEventRequest` / `UpdateEventRequest`와 OpenAPI / `server-docs`를 **함께** 대조한다.
- **행사 등록/수정 팝업**(`features/event/event-list`)은 길 안내·행사 안내를 **`eventDescription` 한 필드에 병합**해 전송한다. OpenAPI `EventCreateRequestV1` / `EventUpdateRequestV1`의 행사 본문에는 **`placeGuideText`가 없다** (일정 등 다른 API 스키마와 혼동 주의).

### 에러 코드 체계

프로젝트는 정의된 5자리 에러 코드 체계를 사용합니다:

- **Gateway (1XXXX)**: JWT 인증, API 정책, 라우팅, 서버 오류
  - 11XXX: JWT 인증 오류
  - 12XXX: API 버전 정책 오류
  - 13XXX: 라우팅 오류
  - 19XXX: 서버 오류

- **Application (3XXXX)**: 비즈니스 로직 오류
  - 31XXX: 계정/인증 관련
  - 32XXX: 보안 관련
  - 33XXX: 데이터 관련

- **Common (9XXXX)**: 공통 시스템 오류
  - 90XXX: 시스템 공통
  - 91XXX: 요청/파라미터
  - 92XXX: 인증/인가
  - 93XXX: 리소스

**에러 처리**:
- **에러 메시지는 서버가 내려준 `message`를 그대로 표시**합니다. 프론트에서 코드별 메시지를 매핑하지 않습니다.
- `getApiErrorMessage(error, defaultMessage)` 또는 `parseApiError(error)`는 **`@repo/api`**에서 import합니다.
- Gateway JWT 인증 오류 (11XXX) 및 Common 인증 오류 (92XXX)는 `@repo/api` getHttpClient() 인터셉터에서 자동으로 로그인 페이지로 리다이렉트됩니다.
- Gateway 서버 오류 (19XXX)는 동일하게 인터셉터에서 처리됩니다.

## 시작하기

### 사전 요구사항

- Node.js **22.21.1** (`fe/.nvmrc`·`engines` 고정, Volta 권장)
- pnpm 10.x (`fe/package.json`의 `packageManager`·`engines`와 맞출 것)

### 설치

webAdmin은 fe pnpm workspace 내에 있습니다. design-token은 `fe/packages/design-token`으로 workspace 패키지로 연동됩니다.

**1. fe 모노레포 클론**

```bash
git clone [ef 저장소 URL]
cd ef
```

**2. 의존성 설치 및 실행**

```bash
cd fe
pnpm install
pnpm dev:admin        # webAdmin (localhost:8001)
```

브라우저에서 http://localhost:8001 을 열어 확인하세요.

### 환경 변수 설정

프로젝트는 환경별로 다른 환경 변수 파일을 사용합니다:

**환경 변수 파일 구조:**
- `.env` - 로컬 개발 공통 기본값 (선택사항)
- `.env.dev` - 개발 환경 (develop 브랜치 배포용)
- `.env.prod` - 운영 환경 (main 브랜치 배포용)

**로컬 개발 시 `.env` 파일 예시** (자세한 규칙은 [docs/SETUP-GUIDE.md](./docs/SETUP-GUIDE.md)와 동일):
```env
# API 서버 설정 (로컬 개발용)
# 기본값: http://localhost:9999 (코드: `shared/config/env.ts`)
VITE_API_BASE_URL=http://localhost:9999

# 개발 시 오설정 확인용(기본 web). Gateway `clientType`은 `web` 고정.
# VITE_APP_PLATFORM=web
```

**참고**: 
- `.env` 파일이 없어도 기본값(`http://localhost:9999`)으로 게이트웨이에 연결됩니다.
- `VITE_SYSTEM_CODE`, `VITE_SYSTEM_TITLE`, `VITE_APP_NAME`, `VITE_APP_VERSION` 등은 사용하지 않습니다.
- **알림**: `NotificationInit`에서 인증·조직 준비 후 목록 조회 + SSE 연결. 상세는 [docs/FRONTEND-DEVELOPMENT-GUIDE.md](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) §5.
- `.env.dev` / `.env.prod`는 **gitignore** — 로컬·CI에서 별도 주입. [SETUP-GUIDE](./docs/SETUP-GUIDE.md) 참고.

### 개발 서버 실행

```bash
cd fe && pnpm dev:admin
# 또는 fe/webAdmin에서: pnpm dev
```

브라우저에서 http://localhost:8001을 열어 애플리케이션을 확인하세요.

**참고**: 
- 개발 서버는 `localhost:8001`에서 실행됩니다.
- `package.json`의 `dev` 스크립트에서 호스트와 포트가 설정되어 있습니다.

### 빌드

```bash
cd fe && pnpm build:admin:dev
# 또는 fe/webAdmin에서: pnpm build
```

빌드된 파일은 `dist/` 디렉토리에 생성됩니다.

### 프리뷰

```bash
pnpm preview
```

빌드된 애플리케이션을 로컬에서 미리 볼 수 있습니다.

## 스크립트

**주요 스크립트** (fe 루트 또는 fe/webAdmin에서):
- `pnpm dev:admin` - 개발 서버 (localhost:8001)
- `pnpm build:admin:dev` / `pnpm build:admin:prod` - 개발/운영 빌드
- `pnpm test` / `pnpm test:run` - Jest 단위 테스트
- `pnpm e2e` - Playwright E2E (`playwright.config.ts`가 `pnpm dev`로 8001 기동·재사용, 실 API/게이트웨이는 `VITE_API_BASE_URL` — [TESTING-GUIDE](./docs/TESTING-GUIDE.md) §7)
- `pnpm type-check` - TypeScript 타입 체크 (`tsc -b`)
- `pnpm generate:routes` - `@tanstack/router-cli`(`tsr generate`)로 `routeTree.gen.ts` 생성

## 성능 최적화

### 번들 최적화

프로젝트는 다음과 같은 최적화 전략을 적용합니다:

#### 1. 코드 스플리팅
- **Vendor Chunk 분리**: 
  - React core (`react-runtime`): React와 React-DOM만 별도 청크로 분리
  - TanStack 라이브러리 (`tanstack`): Router, Query, Table 등 통합 청크로 분리
  - 기타 라이브러리 (Radix UI 등): 기본 Rollup 동작에 따라 자동 분리
- **라우트 기반 분리**: TanStack Router가 자동으로 라우트별 코드 스플리팅
- **초기 로드 최소화**: 필요한 chunk만 병렬 로드

**구현 위치**: `vite.config.ts`의 `manualChunks` 옵션

#### 2. 버전 관리 전략
- **핵심 패키지 고정**: React, Router, Query 등은 정확한 버전 사용
- **유틸리티 범위 허용**: 나머지는 `^` 사용하여 보안 패치 자동 수신
- **pnpm-lock.yaml**: fe 루트에 있으며, Git에 커밋하여 재현 가능한 빌드 보장

#### 3. 개발 서버 최적화
- **의존성 사전 번들링**: 핵심 라이브러리 사전 처리
- **파일 감시 최적화**: node_modules 제외
- **HMR 최적화**: 빠른 핫 리로드

## DataGrid (TanStack Table) 사용

### 통합 방식

DataGrid는 TanStack Table v8 기반으로 구현되어 있습니다. 순수 Tailwind CSS로 스타일링하며 외부 라이선스 의존성이 없습니다.

```typescript
// shared/components — 로직 포함 (readFormat 공통코드 치환 내장)
import { DataGrid, type DataGridColumn } from '@/shared/components/data-grid'
import { DataGridEmpty } from '@/shared/components/data-grid-empty'
```

- **위치**: `shared/components/data-grid.tsx` — readFormat·페이지네이션 등 로직 포함, `@/shared/ui`에 포함되지 않음
- **스타일링**: 순수 Tailwind CSS 기반, 별도 CSS 파일 없음

### 주요 기능

- 컬럼 고정(sticky pinning), 정렬, 페이지네이션, 행 선택(단일/다중; 권장: `selectedKeys` + `dataItemKey`, 상세는 COMPONENT-GUIDE §7)
- 커스텀 셀 렌더러: `cells.data: (props) => ReactNode`
- 빈 상태: `DataGridEmpty` 또는 `children` prop으로 커스터마이징

자세한 사용법은 [컴포넌트 개발 가이드](./docs/COMPONENT-GUIDE.md) §8을 참고하세요.

## 코딩 컨벤션

### 파일 명명 규칙

- 컴포넌트: `PascalCase.tsx` (예: `UserCard.tsx`)
- API 함수: `@repo/api/*` 모듈 직접 사용 (`api/` 서브폴더 생성 금지 — ARCHITECTURE 규칙 4)
- 유틸리티: `camelCase.ts` (예: `utils.ts`)
- 타입: `PascalCase` (예: `User`, `LoginRequest`)
- 상수: `UPPER_SNAKE_CASE` (예: `API_BASE_URL`)

### Import 순서

```typescript
// 1. 외부 라이브러리
import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'

// 2. 내부 라이브러리 (레이어 순서대로)
import { Button } from '@/shared/ui/button'
import type { User } from '@/entities/auth/types'
import { login } from '@repo/api/auth'

// 3. 상대 경로
import { UserCard } from './UserCard'
import type { UserCardProps } from './types'
```

### 컴포넌트 작성 규칙

```tsx
// ✅ Good: Arrow Function, 명확한 타입, Props 인터페이스 분리
interface UserCardProps {
  user: User
  onEdit?: (id: string) => void
}

export const UserCard = ({ user, onEdit }: UserCardProps) => {
  return <Card>...</Card>
}
UserCard.displayName = "UserCard"

// ❌ Bad: function 키워드, any 사용, 인라인 타입
export function UserCard({ user, onEdit }: { user: any, onEdit: any }) {
  return <Card>...</Card>
}
```

**핵심 규칙:**
- 모든 컴포넌트는 Arrow Function으로 작성
- `shared/ui` 컴포넌트는 `React.forwardRef` 필수
- 모든 export 컴포넌트에 `displayName` 명시

자세한 내용은 [컴포넌트 개발 가이드](./docs/COMPONENT-GUIDE.md)를 참고하세요.

## design-token 연동

`@repo/design-token`은 모노레포 `fe/packages/design-token` 워크스페이스 패키지이다.

### 공유 API 유틸리티

```typescript
// API 에러 메시지 추출
import { getApiErrorMessage, parseApiError } from '@repo/api'

// API URL 빌더 (shared/config/api.ts에서 clientType: 'web' 래핑)
import { buildApiUrl } from '@/shared/config/api' // => '/web/v1/...'
```

### 타입

Gateway 응답·API 타입은 **`@repo/api`**(`ServerResponse` 등, `packages/api/src/types`)를 사용한다. `@repo/design-token`은 주로 **디자인 토큰·Tailwind 프리셋**이다.

### Tailwind 프리셋

`tailwind.config.js`에서 워크스페이스 패키지 프리셋 사용:

```javascript
import efPreset from '@repo/design-token/tailwind/preset.js'

export default {
  presets: [efPreset],
}
```

### design-token

소스는 모노레포 `fe/packages/design-token`이다. 별도 클론 절차 없이 `pnpm install`로 연결된다.

## 인증 플로우 및 가드

- **인증 저장**: Access Token은 **`localStorage('auth-access-token')`** (탭 간 공유). Refresh Token·유저 등은 Zustand persist `auth-storage` → localStorage. **RT는 refresh 시 디스크 우선 읽기 + `AuthInit`에서 `storage`로 다 탭 스토어 동기화**. **`wrapTokenRefreshExecution`**: Web Locks + `runRefreshOnce`. **`authRequestScope`**(Abort + **`mergeWithLogoutAbort`** for SSE) + **`authEpoch`**(`clearTokens`에서도 +1, `clearAuth`에서 +1). refresh 실패 UI는 `authErrorUiCoalesce`(`localStorage` try/catch). 아이디 기억하기는 **이메일만** localStorage(`auth-saved-email`)
- **가드**: 라우트 인증 여부는 **`app/router/guards`의 `getAuthStateSync()`만 사용**. `/_authenticated`에 `authenticatedLayoutGuard` 적용(미인증 → `/`, 조직 미선택 → `/auth/select-client`).
- **FSD 준수**: `shared`는 `entities`를 import하지 않음. `@repo/api` 초기화·토큰 콜백은 **`app/api/setup.ts`**의 `setupApi` (`setTokens`, `wrapTokenRefreshExecution`, `onAuthError` 등).
- **플로우**: 로그인 후 `requireClientSelection`이면 `/auth/select-client`로 이동. 조직 선택 후 정식 토큰 발급. 상세는 [프론트엔드 개발 가이드](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) §4.3·§4.5 참고.

## 신규 개발자 투입 시 참고

| 확인할 내용 | 참고 위치 |
|------------|-----------|
| **아키텍처·레이어** | [docs/ARCHITECTURE.md](./docs/ARCHITECTURE.md) — FSD, shared↛entities, API 분리 |
| **인증·API·가드** | [docs/FRONTEND-DEVELOPMENT-GUIDE.md](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) — §4 API 플로우, §4.5 인증·가드 |
| **컴포넌트·스타일** | [docs/COMPONENT-GUIDE.md](./docs/COMPONENT-GUIDE.md) — Arrow Function, displayName, Tailwind·shadcn |
| **폼 검증** | [docs/FORM_VALIDATION_GUIDE.md](./docs/FORM_VALIDATION_GUIDE.md) — Zod + react-hook-form |
| **테스트** | [docs/TESTING-GUIDE.md](./docs/TESTING-GUIDE.md) — Jest 단위, Playwright E2E (§7) |
| **환경 구축** | [docs/SETUP-GUIDE.md](./docs/SETUP-GUIDE.md) — Node, design-token, 환경 변수 |

- **코드 컨벤션**: 컴포넌트는 Arrow Function + `displayName`, API는 `@repo/api/*` 모듈 함수 직접 호출, 인증 상태는 `getAuthStateSync()`로만 판단.

## 문서

- [문서 인덱스](./docs/README.md) — 이 폴더(`webAdmin/docs/*.md`) 목록
- [아키텍처 가이드](./docs/ARCHITECTURE.md) - FSD 아키텍처, shared/ui·primitives, design-token 연동
- [컴포넌트 개발 가이드](./docs/COMPONENT-GUIDE.md) - 컴포넌트 작성 규칙, Tailwind·shadcn, DataGrid
- [셋업 가이드](./docs/SETUP-GUIDE.md) - 개발 환경 구축, design-token 클론
- [프론트엔드 개발 가이드](./docs/FRONTEND-DEVELOPMENT-GUIDE.md) - API 플로우, 인증·가드, 개발 예시
- [테스트 가이드](./docs/TESTING-GUIDE.md) - Jest 단위 테스트, Playwright E2E (§7)
- [폼 검증 가이드](./docs/FORM_VALIDATION_GUIDE.md) - Zod + react-hook-form

## 라이선스

MIT License

