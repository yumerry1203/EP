# webAdmin 개발 환경 구축 가이드

**코드베이스 대조:** `fe/package.json`·`fe/webAdmin/package.json`·`fe/webAdmin/tailwind.config.js`·`fe/webAdmin/vite.config.ts` 기준. 명령·엔진·경로는 이 파일들이 정본.

## 사전 요구사항

### 필수 소프트웨어

1. **Node.js** **22.21.1** 고정 — 정본: `fe/package.json` `engines.node`, `fe/.nvmrc`
   - **nvm-windows** (CI와 동일 계열): `fe/`에서 `nvm install 22.21.1 && nvm use 22.21.1` (또는 `.nvmrc` 사용)
   - **직접 설치**: https://nodejs.org/download/release/v22.21.1/
   - **fnm**: `engines.node`와 동일하게 **22.21.1** 고정

2. **패키지 매니저**
   - **pnpm 10.x** (`fe/package.json`: `"packageManager": "pnpm@10.0.0"`, `"engines": { "pnpm": ">=10.0.0 <11.0.0" }`)

3. **Git**
   - [공식 웹사이트](https://git-scm.com/)에서 다운로드

### 버전 확인

```bash
node --version    # v22.21.1
pnpm --version    # 10.x (fe 루트 기준)
git --version     # 2.0.0 이상
```

### 버전 매니저 (선택)

**nvm-windows**·**fnm** 등으로 Node **22.21.1**(`fe/.nvmrc`·CI와 동일)을 쓰면 된다. PATH에 **여러 `node.exe`가 겹치지 않게** 한다(`where.exe node`로 확인).

| 증상 | 해결 |
|------|------|
| `node -v`가 `v22.21.1`이 아님 | `engines.node`는 **22.21.1만** 허용. PATH에서 잘못된 `node.exe` 제거 후 22.21.1 단일 설치 |
| `node -v`가 engines 밖 | 22.21.1로 맞춤 (`fe/.nvmrc`·공식 릴리스) |
| PATH에 여러 Node | `where.exe node`(Windows)로 실제 실행 파일 확인 |
| `pnpm install` 시 engines 경고 | `node -v`·`pnpm -v`가 `package.json`의 `engines`·`packageManager`와 일치하는지 확인 |

## 프로젝트 설정

webAdmin은 **fe pnpm workspace** 내에 있으며, design-token은 `fe/packages/design-token`으로 workspace 패키지로 연동됩니다.

### 1. fe 모노레포 클론

README·`pnpm-workspace.yaml` 기준 모노레포 루트 디렉터리명은 **`fe/`** 이다.

```bash
git clone <플랫폼 fe 저장소 URL>
cd fe
```

### 2. 의존성 설치 및 실행

```bash
cd fe
pnpm install          # lefthook git hook 자동 등록 (prepare → lefthook install)
pnpm dev:admin        # webAdmin (localhost:8001)
```

`pnpm install` 한 번에 다음이 같이 일어난다:
- `@repo/design-token` / `@repo/icons` 빌드 (각 패키지 `prepare`)
- webAdmin 라우트 자동 생성 (`webAdmin/postinstall` — `tsr generate`)
- **lefthook 설치 + `fe/.git/hooks/{pre-commit,pre-push}` sync** (root `prepare`)
- **`pnpm.patchedDependencies`·`pnpm.overrides` 적용** (Expo CLI patch · transitive 보안 bump — [fe/README.md §의존성 보안](../../README.md))

git hook 동작:
- **pre-commit**: staged 파일만 `eslint --fix` (webAdmin / appUser / packages)
- **pre-push**: `pnpm type-check` (양쪽 + packages 병렬)

정본: [`fe/lefthook.yml`](../../lefthook.yml). 수동 재등록: `pnpm exec lefthook install`.

### 3. design-token 업데이트

`@repo/design-token`은 **이 모노레포 안**의 `fe/packages/design-token`이다. 브랜치를 최신으로 맞추려면 **저장소 루트에서** `git pull`하면 된다. 패키지 디렉터리만 따로 클론하는 구조가 아니다.

### 4. 환경 변수 설정

정본 예시: **`webAdmin/.env.example`** (복사 후 `.env` / `.env.local`로 사용).

**환경 변수 파일 구조** (`webAdmin/.gitignore` 기준):
- `.env` / `.env.local` — 로컬 개발 (커밋 안 함)
- `.env.dev` / `.env.prod` — 선택, 배포·로컬 시나리오용 (커밋 안 함)

**로컬 개발 시 `.env` 예시** (게이트웨이를 로컬에서 띄운 경우):
```env
# API — 비어 있으면 코드 폴백: http://localhost:9999 (`shared/config/env.ts`의 ENV.API_BASE_URL)
VITE_API_BASE_URL=http://localhost:9999

# 진단용. HTTP clientType·`/web/...` 접두는 웹 관리자에서 `web` 고정이며 이 값으로 `/app/...`로 바뀌지 않음.
# VITE_APP_PLATFORM=web
```

**참고**:
- `VITE_API_BASE_URL` 미설정 시에도 `ENV.API_BASE_URL`이 **`http://localhost:9999`** 로 폴백된다 (`env.ts`).
- 개발 게이트웨이 풀 URL 예시는 `.env.example`(`https://eventflow-gw-dev.fingate.kr` 등)을 따른다.
- `VITE_SYSTEM_CODE`, `VITE_SYSTEM_TITLE`, `VITE_APP_NAME`, `VITE_APP_VERSION`은 사용하지 않는다.
- **개발 서버 바인딩**: `vite.config.ts`는 `DEV_SERVER_HOST`를 읽는다(미설정 시 `localhost`). LAN에서 접속할 때만 `.env.local` 등에 `DEV_SERVER_HOST=0.0.0.0`을 설정. Vite **6.4.x**에는 WebSocket Origin 검증 패치가 포함되어 있다.
- CI/CD에서는 Parameter Store·GitLab CI Variables 등으로 주입한다.

### 5. 개발 서버 실행

`webAdmin` 패키지 스크립트: `vite --mode dev` (`fe/webAdmin/package.json`의 `"dev"`). 개발 서버 URL·포트는 `vite.config.ts`에서 설정(기본 `localhost:8001`).

```bash
# 권장: fe 모노레포 루트에서
cd fe
pnpm dev:admin

# 또는 webAdmin 패키지 디렉터리에서
cd fe/webAdmin
pnpm dev
```

브라우저에서 http://localhost:8001 을 열어 애플리케이션을 확인하세요.

**참고**:
- **fe 루트에 루트용 `pnpm dev` 스크립트는 없습니다** — `pnpm dev:admin` 또는 `webAdmin`에서 `pnpm dev`를 사용합니다.
- 기본 URL은 `http://localhost:8001` (`vite.config.ts`의 `server.port`). 호스트는 `DEV_SERVER_HOST`로 덮어쓸 수 있다.
- TypeScript, Vite, ESLint, Tailwind 설정은 이미 포함되어 있다. 참고: `webAdmin/tsconfig.json`, `vite.config.ts`, `eslint.config.js`, `tailwind.config.js`.

## Git 워크플로우

### 브랜치 전략

```
main          - 프로덕션 브랜치
develop       - 개발 브랜치
feature/*     - 기능 개발
bugfix/*      - 버그 수정
hotfix/*      - 긴급 수정
```

### 커밋 메시지 규칙

```
feat: 새로운 기능 추가
fix: 버그 수정
docs: 문서 수정
style: 코드 포맷팅, 세미콜론 누락 등
refactor: 코드 리팩토링
test: 테스트 코드 추가
chore: 빌드 업무, 패키지 매니저 설정 등
```

예시:

```bash
git commit -m "feat: 로그인 폼 컴포넌트 추가"
git commit -m "fix: 사용자 카드 렌더링 오류 수정"
git commit -m "docs: 아키텍처 문서 업데이트"
```

## 개발 워크플로우

### 1. 새로운 기능 개발

```bash
# 1. develop 브랜치에서 feature 브랜치 생성
git checkout develop
git pull origin develop
git checkout -b feature/login-form

# 2. 코드 작성 및 테스트

# 3. 커밋
git add .
git commit -m "feat: 로그인 폼 구현"

# 4. 푸시
git push origin feature/login-form

# 5. Pull Request 생성 (GitHub/GitLab)

# 6. 코드 리뷰 및 머지
```

### 2. 버그 수정

```bash
# 1. bugfix 브랜치 생성
git checkout -b bugfix/user-card-error

# 2. 버그 수정

# 3. 커밋 및 푸시
git commit -m "fix: 사용자 카드 렌더링 오류 수정"
git push origin bugfix/user-card-error

# 4. Pull Request 생성
```

## 빌드 및 배포

### 로컬 빌드

```bash
# TypeScript 타입 체크
pnpm type-check

# 개발 빌드 (develop 브랜치용) — fe 루트에서
pnpm build:admin:dev

# 운영 빌드 (main 브랜치용) — fe 루트에서
pnpm build:admin:prod

# 빌드 결과 미리보기 — fe 루트에서는 `preview:admin`, webAdmin 폴더에서는 `pnpm preview`
pnpm preview:admin
```

> **빌드 순서 주의**: webAdmin `package.json`의 `build` / `build:prod`는 `pnpm generate:routes && tsc -b && vite build` 순서입니다. `generate:routes`는 `@tanstack/router-cli`의 `tsr generate`로 `routeTree.gen.ts`를 생성합니다 (Vite 빌드 없이 라우트 스캔만 수행). 루트의 `pnpm build:admin:dev` / `build:admin:prod`는 위 스크립트를 호출합니다.
>
> **`webAdmin/tsconfig.json` 구조**: `files: []`와 `references`만 둡니다. `compilerOptions`(paths 등)는 두지 않습니다. 실제 앱 타입 검사는 `tsconfig.app.json`이 담당합니다. **Playwright 스펙(`e2e/**/*.ts`)은 references에 넣지 않고**, `pnpm -F webAdmin type-check:e2e` 또는 fe 루트 `pnpm type-check:admin:e2e`로 별도 검사합니다.
>
> **GitLab CI**: `fe/` 루트에서 `pnpm install` 후 `pnpm build:admin:prod`(webAdmin 프로덕션 빌드)를 실행합니다.

### 배포 준비

1. **환경 변수 설정**
   - `.env.dev` - 개발 환경 (develop 브랜치용, **gitignore** — 로컬 직접 생성)
   - `.env.prod` - 운영 환경 (main 브랜치용, **gitignore** — 로컬 직접 생성)
   - CI/CD 배포 시: AWS Parameter Store + GitLab CI/CD Variables에서 자동 주입.

2. **빌드 최적화 확인**
   - 번들 사이즈 확인
   - 코드 스플리팅 확인
   - 이미지 최적화 확인

## 문제 해결

### 포트가 이미 사용 중

```bash
# 다른 포트로 실행 (fe/webAdmin 디렉터리에서)
pnpm dev -- --port 3000
```

또는 `vite.config.ts`에서 포트 변경:

```typescript
export default defineConfig({
  server: {
    port: 3000,
  },
})
```

### 의존성 충돌

```bash
# node_modules 삭제 후 재설치 (fe/ 루트)
pnpm clean    # 또는 node_modules 수동 삭제
pnpm install
```

> **참고**: webAdmin은 pnpm workspace를 사용하므로 fe 루트에서 `pnpm install`을 실행합니다.

### Transitive 보안 (`pnpm audit`)

webAdmin은 **직접** `postcss@8.5.15`(Tailwind devDep)를 선언한다. Expo·Metro 쪽 transitive `postcss`/`yaml`/`ws`는 **`fe/package.json` `pnpm.overrides`**로 패치(minor·patch) 상향 — upstream(Expo SDK)이 따라잡기 전까지의 임시 안전망.

| 패키지 | webAdmin 관련 경로 | FE 소스 직접 import |
|--------|-------------------|---------------------|
| `postcss` | `webAdmin/package.json` devDep + Expo `@expo/metro-config` | Tailwind 파이프라인만 |
| `ws` | `jest-environment-jsdom` → `jsdom` (Jest 30) | **없음** (테스트 런타임) |

```bash
cd fe
pnpm audit          # moderate 잔여 시 uuid@7(expo→xcode) — override 보류, upstream 대기
pnpm why ws         # 경로 추적
```

상세 정책·override 표: [`.claude/knowledge/monorepo.md`](../../.claude/knowledge/monorepo.md) §pnpm 의존성 보안 · 모노레포 개요: [README.md §의존성 보안](../../README.md).

### TypeScript 오류

```bash
# TypeScript 캐시 삭제
rm -rf .tsbuildinfo

# VSCode TypeScript 서버 재시작
Cmd/Ctrl + Shift + P -> "TypeScript: Restart TS Server"
```

### Hot Module Replacement (HMR) 작동 안 함

```bash
# Vite 서버 재시작
Ctrl + C
pnpm dev
# (실행 위치: fe/webAdmin)
```

## 유용한 도구

### 브라우저 확장 프로그램

- **React Developer Tools**: React 컴포넌트 디버깅
- **TanStack Query DevTools**: `@tanstack/react-query-devtools`(개발 빌드에서 사용 시)
- 상태 관리는 **Zustand** — Redux DevTools는 해당 없음

### Chrome DevTools 팁

```
Cmd/Ctrl + Shift + P    - 커맨드 팔레트
Cmd/Ctrl + Shift + C    - 요소 선택
Cmd/Ctrl + Shift + M    - 모바일 뷰 토글
```

## 성능 최적화 팁

### 1. React DevTools Profiler 사용

```
1. React DevTools 설치
2. Profiler 탭 열기
3. 녹화 시작
4. 액션 수행
5. 성능 분석
```

### 2. Lighthouse 사용

```
1. Chrome DevTools 열기
2. Lighthouse 탭 선택
3. 분석 실행
4. 권장사항 확인 및 개선
```

### 3. Vite Bundle Visualizer

`rollup-plugin-visualizer`는 **이미** `webAdmin/package.json` devDependencies 및 `vite.config.ts`에 포함되어 있다. **`--mode prod` / production 빌드**에서만 활성화되며, 산출물은 저장소 루트 기준 `webAdmin/dist/stats.html`이다.

```bash
pnpm build:admin:prod
# 브라우저로 webAdmin/dist/stats.html 열기 (CI에서는 생성만 하고 open 하지 않음)
```

## 추가 리소스

### 공식 문서

- [Vite 문서](https://vitejs.dev/)
- [React 문서](https://react.dev/)
- [TanStack Query 문서](https://tanstack.com/query)
- [TanStack Router 문서](https://tanstack.com/router)
- [Tailwind CSS 문서](https://tailwindcss.com/)

### 학습 자료

- [Feature-Sliced Design](https://feature-sliced.design/)
- [React TypeScript Cheatsheet](https://react-typescript-cheatsheet.netlify.app/)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/handbook/)

### 커뮤니티

- [React Discord](https://discord.gg/react)
- [TanStack Discord](https://discord.gg/tanstack)
- [Stack Overflow](https://stackoverflow.com/questions/tagged/reactjs)

## design-token 연동 (workspace 패키지)

webAdmin은 `@repo/design-token` 패키지를 **fe/packages/design-token** workspace 패키지로 사용합니다.

### 구조

```
fe/
├── packages/
│   ├── design-token/    ← @repo/design-token (workspace:*)
│   │   ├── src/
│   │   │   ├── tokens/    # 디자인 토큰 (색상, 타이포그래피, radius, shadow, zIndex — spacing 전용 토큰 없음)
│   │   │   ├── tailwind/  # preset.js(web), preset.native.js 소스 — appUser는 dist `preset.native.cjs`
│   │   │   └── styles/    # CSS 변수, 폰트 정의
│   │   └── package.json
│   └── api/       ← @repo/api (workspace:*)
│       └── src/       # API 타입, 에러 코드 상수, URL 빌더, 에러 유틸
├── webAdmin/
│   ├── src/
│   └── tailwind.config.js  # presets: [designTokenPreset] (정본은 이 파일)
└── pnpm-workspace.yaml
```

> **참고**: `@repo/design-token`은 디자인 토큰 전용입니다. API 유틸리티는 `@repo/api` 패키지를 사용하세요.

### 사용 방법

```typescript
// API 에러 메시지 — @repo/api 직접 import (@repo/design-token에는 API 유틸 없음)
import { parseApiError, getApiErrorMessage, BIZ_ERROR_CODES } from '@repo/api'

// API URL 빌더
import { buildApiUrl } from '@/shared/config/api' // => '/web/v1/...'

// 타입
import type { ServerResponse, ApiError, PageResponse } from '@repo/api/types'
```

### Tailwind 프리셋

`tailwind.config.js`에서 design-token 프리셋을 사용합니다:

```javascript
import { colors } from '@repo/design-token/tokens'
import designTokenPreset from '@repo/design-token/tailwind/preset.js'

export default {
  presets: [designTokenPreset],
  theme: { extend: { colors: { 'point-gray-hover': colors.gray[1] } } },
  // content, plugins… — 전체는 fe/webAdmin/tailwind.config.js
}
```

자세한 내용은 [아키텍처 문서](./ARCHITECTURE.md)의 "design-token 연동" 섹션을 참고하세요.

## 다음 단계

1. [아키텍처 문서](./ARCHITECTURE.md) 읽기
2. [컴포넌트 개발 가이드](./COMPONENT-GUIDE.md) 확인
3. [프론트엔드 개발 가이드](./FRONTEND-DEVELOPMENT-GUIDE.md) 확인
4. [테스트 가이드](./TESTING-GUIDE.md) 확인 — Jest 단위 테스트, Playwright E2E (§7)

