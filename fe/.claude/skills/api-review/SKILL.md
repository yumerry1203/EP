---
name: api-review
description: |
  Use when performing end-to-end API layer verification across the fe monorepo.
  Triggers: "API 검증", "스펙 정합성", "전체 감사", "API audit",
  "server-docs 맞는지", "OpenAPI 대조", "프론트 API 소비 검증",
  "전체 검수", "릴리즈 전 검증".

  Cascading 5-phase verification: server-docs ↔ OpenAPI ↔ @repo/api ↔ frontend consumption ↔ conventions ↔ documentation.
---

# Full-Stack API Verification

> 5-phase cascading trust chain: 서버 스펙 → OpenAPI → @repo/api → 프론트엔드 소비 → 컨벤션 → 문서 정합성
> **읽기 전용 감사** — 진단·리포트만 한다. 발견한 드리프트의 **코드 수정은 `/openapi-sync`**.

## 언제 쓰나

- 릴리즈 전 전면 감사 (5단계 trust chain)
- `@repo/api` 모듈 추가·변경 후 전체 정합성 확인
- 서버 배포 후 드리프트 **점검** (수정 아님 — 코드 수정은 `/openapi-sync`)
- "API가 맞는지 확인해줘", "스펙 정합성 확인"

**쓰지 마** — 단일 모듈 필드 확인만 필요하면 `api-spec-verifier` 에이전트 직접 호출. OpenAPI만 대조하면 `openapi-spec-verifier` 에이전트 직접 호출. **서버 계약이 바뀌어 코드를 고쳐야 하면 `/openapi-sync`** — 이 스킬은 코드를 수정하지 않는다. **순수 문서 정합·컨벤션 검증(+자동 수정)은 `/docs-review`** — 여기 Phase 5 는 API 문서에 한정.

## Phase 개요

```
Phase 1: server-docs ↔ OpenAPI   (스펙 소스 신뢰 확립)
    ↓ OpenAPI 신뢰 확정
Phase 2: OpenAPI ↔ @repo/api     (모듈 1:1 매칭)
    ↓ api 모듈 신뢰 확정
Phase 3: @repo/api ↔ Frontend    (소비처 프로퍼티·필드 검증)
    ↓ 소비 정합성 확정
Phase 4: Code Convention         (아키텍처·FSD·NativeWind 규칙)
    ↓
Phase 5: Documentation Sync      (모든 .md ↔ 실제 코드베이스)
```

**부분 실행 가능**: "Phase 2만 돌려줘", "문서 검증만" — 사용자가 특정 Phase만 요청하면 해당 Phase만 실행.

---

## Phase 1: server-docs ↔ OpenAPI 스펙 검증

**목표**: OpenAPI 라이브 스펙이 server-docs(서버 개발자 제공 HTML 명세)와 일치하는지 확인하여 OpenAPI를 신뢰할 수 있는 source of truth로 확립.

### 데이터 소스

| 소스 | 위치 | 형식 |
|------|------|------|
| **server-docs** | **ef/server-docs/docs-api** — `fe` 루트에서 `../server-docs/docs-api/biz/` | 정적 HTML (컨트롤러별 1파일, ~54개) |
| **OpenAPI 3.1.0** | `https://eventflow-gw-dev.fingate.kr/v3/api-docs` | 라이브 JSON |

### 절차

1. **OpenAPI 스펙 다운로드**:
```bash
curl -sk https://eventflow-gw-dev.fingate.kr/v3/api-docs -o /tmp/openapi-spec.json
node -e "const s=JSON.parse(require('fs').readFileSync('/tmp/openapi-spec.json','utf8')); console.log('paths:', Object.keys(s.paths).length, 'schemas:', Object.keys(s.components?.schemas||{}).length)"
```

2. **OpenAPI 엔드포인트 목록 추출**:
```bash
node -e "
const s=JSON.parse(require('fs').readFileSync('/tmp/openapi-spec.json','utf8'));
for (const [path, methods] of Object.entries(s.paths || {})) {
  for (const [method, detail] of Object.entries(methods)) {
    if (['get','post','put','delete','patch'].includes(method)) {
      console.log(method.toUpperCase() + ' ' + path + ' [' + (detail.tags||[]).join(', ') + ']');
    }
  }
}
" | sort
```

3. **server-docs 컨트롤러 목록 추출** (`fe/` 루트에서 실행, 경로는 워크스페이스에 맞게 조정):
```bash
# 예: Git Bash · fe 디렉터리에서 ef/server-docs 를 가리킴
find ../server-docs/docs-api/biz -name '*.html' | sort
```

4. **교차 대조**:
   - OpenAPI tags ↔ server-docs HTML 파일명 매칭
   - 각 컨트롤러의 엔드포인트 수 비교
   - server-docs HTML에서 endpoint URL 패턴 추출 → OpenAPI path와 비교
   - **드리프트 허용 범위**: server-docs가 스냅샷이라 OpenAPI보다 뒤처질 수 있음. 신규 엔드포인트가 OpenAPI에만 있으면 🟡, server-docs에만 있으면 🔴.

5. **FE 무관 컨트롤러 제외**: `*-internal-*`, `qa-error-log`, `batch-trigger`, `init-data` — 보고서에서 제외하되 목록은 명시.

### Phase 1 판정

- 🟢 **OpenAPI 신뢰 가능**: 주요 비즈니스 컨트롤러가 server-docs와 일치 → Phase 2 진행
- 🟡 **부분 불일치**: 일부 엔드포인트 차이 있으나 FE 영향 범위 제한적 → Phase 2 진행하되 불일치 목록 첨부
- 🔴 **심각한 불일치**: 핵심 컨트롤러(login, event, participant 등) 스키마 불일치 → 서버팀 확인 필요, Phase 2 보류

---

## Phase 2: OpenAPI ↔ @repo/api 모듈 검증

**목표**: `packages/api/package.json`의 `exports`가 정본이다. 루트 `.` · `./types`는 별도이고, 비즈니스 모듈 `./<name>`는 **30개**(`src/modules/`의 본체 모듈 파일과 대응; `*.test.ts` 제외). 모든 `api*` 함수가 OpenAPI 스펙과 대응하는지 검증한다.

### 에이전트 활용

`openapi-spec-verifier` 에이전트를 Task로 디스패치. 에이전트가 이미 갖고 있는 기능:
- OpenAPI JSON 파싱
- 컨트롤러 → 모듈 매핑 테이블
- 경로·메서드·Request/Response 스키마 필드 단위 비교
- 커버리지 요약

### 추가 검증 (에이전트 결과에 보완)

| 검증 항목 | 방법 |
|-----------|------|
| **헬퍼 선택 정합** | `apiPost` = `/web\|app/v1/`, `apiPostSys` = `/sys/v1/` |
| **유령 엔드포인트** | api에 있지만 OpenAPI에 없는 함수 (삭제된 API) |
| **누락 엔드포인트** | OpenAPI에 있지만 api 모듈이 없는 것 (신규 추가 필요) |
| **타입 정밀 비교** | OpenAPI `components.schemas.*` ↔ TypeScript `interface` 필드별 |
| **컨벤션 위반** | `*At` vs `*Date`, `totalCount` vs `total`, 엑셀 응답 5필드 |

### 알려진 컨벤션 (검증 시 주의)

- 일시: `*At` (timestamps). 비즈니스 날짜만 `*Date` (`startDate`, `endDate`, `eventDeadlineDate`, `registrationDeadlineDate`)
- 페이지네이션: `totalCount` (NOT `total`)
- 엑셀 업로드 응답: `totalCount`, `successCount`, `failCount`, `failRowList`, `failListExpireAt`
- `inviteName` (NOT `inviterName`), `reagreeTermsList` (login & getCheckReagree 모두 동일)
- 행사 목록 `EventListDtoV1`: `scheduleExistsYn` / `participantExistsYn` — OpenAPI에 **`scheduleCount`/`participantCount` 없음**

---

## Phase 3: @repo/api ↔ 프론트엔드 소비 검증

**목표**: webAdmin·appUser에서 API 함수를 사용할 때 프로퍼티명·리스폰스 필드가 @repo/api 타입과 정확히 일치하는지 검증.

### 절차

1. **API import 전수 조사**:
```bash
# webAdmin
grep -rn "from '@repo/api/" fe/webAdmin/src/ --include='*.ts' --include='*.tsx' | grep -v node_modules

# appUser
grep -rn "from '@repo/api/" fe/appUser/src/ --include='*.ts' --include='*.tsx' | grep -v node_modules
```

2. **소비 패턴 검증** (각 import 사이트별):

| 검증 항목 | 위반 패턴 | 정상 패턴 |
|-----------|-----------|-----------|
| **헬퍼 직접 사용** | `getHttpClient().post<ServerResponse<T>>` | `apiPost<T>(ep, body)` |
| **구 헬퍼 사용** | `postExcelBlob`, `uploadExcelMultipart` | `apiPostBlob`, `apiPostFormData` |
| **requireData 직접 사용** | `requireData(response)`, `.data.data!` | `apiPost` 내부 처리 |
| **하드코딩 필드명** | `response.total`, `item.regDate` | `response.totalCount`, `item.regAt` |
| **에러코드 매직넘버** | `if (code === 31017)` | `if (code === BIZ_ERROR_CODES.DEVICE_CONFLICT)` |
| **URL 하드코딩** | `axios.post('/web/v1/login')` | `apiPost('/login', body)` |

3. **Response 소비 검증**:
   - API 함수의 반환 타입 `Promise<T>` 의 `T` 구조를 확인
   - 소비처에서 `T`의 필드를 접근할 때 TypeScript가 잡지 못하는 런타임 미스매치 탐지:
     - `as` 캐스팅으로 타입 안전성 우회
     - `any` 타입 사용
     - optional chaining으로 존재 여부 불확실한 필드 접근

4. **publicPaths 검증**:
   - 인증 없이 호출되는 API 함수들이 `setup.ts`의 `publicPaths`에 등록되어 있는지
   - `DEFAULT_PUBLIC_PATHS` (api 패키지) + 앱별 `setup.ts` 추가분

### 에이전트 활용

`api-spec-verifier` 에이전트를 Task로 디스패치하여 `knowledge/api.md`·`knowledge/auth.md` 기준 내부 스펙 검증 병행.

---

## Phase 4: 코드 컨벤션 검증

**목표**: API 레이어를 기준으로 각 프로젝트의 아키텍처·컨벤션이 올바르게 설계·적용되었는지 검증.

### webAdmin 검증 (에이전트: `webAdmin-reviewer`)

| 규칙 | 검증 명령 |
|------|-----------|
| FSD 레이어 방향 | features→entities OK, entities→features ❌ |
| 배럴 index.ts 금지 | `Glob('webAdmin/src/features/**/index.ts')` 비어야 함 |
| entities re-export 금지 | `Grep("export.*from" in entities/*/types.ts)` |
| @repo/api 직접 import | features/entities 내 `api/` 폴더 없어야 함 |
| @repo/common-code 경유 | features/UI에서 `useCommonCodeStore` 직접 사용 금지 |
| 도메인 네스팅 | 형제 서브도메인 cross-import 금지 |
| DataGrid readFormat | 코드타입 UPPER_SNAKE_CASE |
| 에러 처리 패턴 | feature 루트 훅에서 `parseApiError` + `getApiErrorMessage` (`model/` 서브폴더 없음 — flat) |

### appUser 검증 (에이전트: `appUser-reviewer`)

| 규칙 | 검증 명령 |
|------|-----------|
| `<Text variant>` 필수 | `<Text>`에 variant prop 없으면 위반 |
| dynamic className 금지 | 템플릿 리터럴 className 금지 |
| arbitrary rounded 금지 | `rounded-[...]` 금지 |
| FlatList 금지 | AppList (FlashList) 사용 |
| Haptics 직접 호출 금지 | `@/shared/lib/haptic` 경유 |
| Light FSD flat | features 내 `model/` 폴더 없어야 함 |
| @repo/api 직접 import | `shared/api/`에 래퍼 만들지 않음 |

### 공통 검증

| 규칙 | 검증 |
|------|------|
| API 함수 헬퍼 4종 준수 | `apiPost`·`apiPostSys`·`apiPostBlob`·`apiPostFormData` 외 사용 금지 |
| BIZ_ERROR_CODES 상수 사용 | 매직넘버 에러코드 금지 |
| 한국어 용어 통일 | `fe/CLAUDE.md` §한국어 용어 통일 8항목 |
| eslint-disable 신규 추가 금지 | `@ts-ignore`, `@ts-expect-error` 포함 |

---

## Phase 5: 문서 ↔ 코드베이스 동기화 검증

**목표**: 모든 .md 파일이 실제 코드베이스와 정확히 일치하는지 검증.

### 검증 대상 문서

| 문서 | 핵심 검증 포인트 |
|------|------------------|
| `fe/CLAUDE.md` | API 헬퍼 테이블, 필드명 규칙, 모듈 추가 절차, 한국어 용어 |
| `fe/README.md` | 디렉터리 구조, 스크립트 명령, 패키지 설명 |
| `webAdmin/CLAUDE.md` | 인증 아키텍처, SSE 이벤트, 에러코드, UserRole, publicPaths |
| `webAdmin/docs/ARCHITECTURE.md` | §5 파일 트리, import 규칙, 도메인 구조, TODO 항목 |
| `webAdmin/docs/COMPONENT-GUIDE.md` | shared/ui vs components 목록, DataGrid API |
| `webAdmin/docs/COMMON-CODE-GUIDE.md` | 코드타입 목록, 훅 시그니처 |
| `webAdmin/docs/FRONTEND-DEVELOPMENT-GUIDE.md` | 프로바이더 트리, API 호출 규약 |
| `appUser/CLAUDE.md` | Provider 순서, NativeWind 규칙, feature 목록, 인증 플로우 |
| `appUser/docs/ARCHITECTURE.md` | 레이어 구조, 라우트 구조 |
| `appUser/docs/CONVENTION.md` | import 규칙, 파일 명명 |
| `appUser/docs/COMPONENT-GUIDE.md` | 공유 컴포넌트 사용법 |
| `.claude/knowledge/*.md` | API 스펙, 인증 플로우, 에러코드 |

### 검증 방법 (문서별)

1. **파일 경로 검증**: 문서에 언급된 모든 파일 경로 → `Glob`으로 존재 확인
2. **컴포넌트·함수명 검증**: 문서에 언급된 심볼 → `Grep`으로 실제 존재·시그니처 확인
3. **수치 검증**: 모듈 수(`package.json` exports `./` 모듈 개수), 테스트 수, 스위트 수 → 실제 카운트와 비교
4. **코드 예시 검증**: 문서의 코드 스니펫 → 실제 코드 패턴과 비교
5. **import 경로 검증**: 문서의 import 예시 → TypeScript 해석 가능 여부
6. **TODO/완료 항목**: ~~취소선~~ 항목이 실제로 완료되었는지, 미완료 항목이 현재 상태 반영

### 자주 발견되는 문서 드리프트

| 드리프트 유형 | 예시 |
|--------------|------|
| 문서의 경로·심볼이 소스에 없음 | 문서에 `utils.ts`의 `foo`가 있다고 하나 해당 식별자 없음 |
| 모듈 수 불일치 | 문서의 모듈 개수 ≠ `package.json` exports `./` 개수 |
| Provider 순서 변경 | 문서와 실제 `index.tsx` 불일치 |
| 에러코드 누락 | 새 BIZ_ERROR_CODES 추가됐지만 knowledge 미반영 |
| 완료 표시 누락 | TODO가 이미 구현됐지만 ~~취소선~~ 미적용 |

---

## 실행 전략

### 병렬 디스패치 (최적 성능)

```
┌─ Phase 1+2: openapi-spec-verifier 에이전트 (스펙 검증)
│
├─ Phase 4a: webAdmin-reviewer 에이전트 (webAdmin 컨벤션)
├─ Phase 4b: appUser-reviewer 에이전트 (appUser 컨벤션)
│
└─ Phase 5: general-purpose 에이전트 (문서 동기화)

→ Phase 3: Phase 2 결과 기반으로 순차 실행
```

Phase 1+2와 Phase 4+5는 독립적이므로 병렬 실행 가능.
Phase 3은 Phase 2 결과(검증된 @repo/api 타입)에 의존하므로 Phase 2 완료 후 실행.

### 선택적 실행

사용자가 특정 Phase만 요청할 수 있음:
- "Phase 2만" → openapi-spec-verifier 에이전트 디스패치
- "문서 검증만" → Phase 5만 실행
- "컨벤션만" → Phase 4만 실행
- "프론트 소비 검증만" → Phase 3만 (단, Phase 2 이전 결과 또는 @repo/api 타입을 신뢰)

---

## 리포트 출력 형식

최종 보고서·점수·통과 내역은 **채팅으로만 공유**하고, **미해결·actionable 항목만** `fe/report/`(남은 작업)에 반영한다 — 점수·이력·완료 표기는 report/에 남기지 않는다. API 계약 확정은 `.claude/knowledge/api.md` 갱신이 정본이다.

```markdown
# Full-Stack API Verification Report

> (선택) 실행 시점 / OpenAPI `info.version` / `@repo/api` exports 모듈 수 / 검증 범위

---

## Phase 1: server-docs ↔ OpenAPI — {🟢|🟡|🔴}
(상세 결과)

## Phase 2: OpenAPI ↔ @repo/api — {🟢|🟡|🔴}
(상세 결과)

## Phase 3: @repo/api ↔ Frontend — {🟢|🟡|🔴}
(상세 결과)

## Phase 4: Code Conventions — {🟢|🟡|🔴}
(상세 결과)

## Phase 5: Documentation Sync — {🟢|🟡|🔴}
(상세 결과)

---

## 종합 요약

| Phase | 판정 | 🔴 | 🟡 | 🟢 |
|-------|------|------|------|------|
| 1. server-docs ↔ OpenAPI | | n | n | n |
| 2. OpenAPI ↔ @repo/api | | n | n | n |
| 3. @repo/api ↔ Frontend | | n | n | n |
| 4. Code Conventions | | n | n | n |
| 5. Documentation Sync | | n | n | n |
| **합계** | | **N** | **N** | **N** |

## 다음 단계
1. 🔴 항목 수정 — 서버 계약 변경발 드리프트면 `/openapi-sync` 로 수정 (이 스킬은 진단만)
2. 🟡 항목 서버팀 확인
3. 수정 후 `pnpm type-check && pnpm lint` 통과 확인
4. 확정 내용은 `.claude/knowledge` 등 정본 파일에 반영
```

---

## 참고 자원

| 자원 | 용도 |
|------|------|
| `.claude/agents/openapi-spec-verifier.md` | Phase 1+2 에이전트 정의 |
| `.claude/agents/api-spec-verifier.md` | Phase 3 에이전트 정의 |
| `.claude/knowledge/api.md` | 확정 API 스펙 (필드명·URL·에러코드) |
| `.claude/knowledge/auth.md` | 인증·토큰·Step 플로우 확정 스펙 |
| `server-docs/docs-api/biz/` | 서버 HTML 명세 (~54 컨트롤러) |
| `packages/api/src/modules/` | @repo/api 모듈 (`exports` 개수와 동일 — 재확인) |
| `packages/api/src/constants.ts` | BIZ_ERROR_CODES 정의 |

## 자주 하는 실수

| 실수 | 증상 | 해결 |
|------|------|------|
| OpenAPI SSL 에러 | WebFetch 실패 | `curl -sk` 사용 |
| `/{clientType}` 경로 매칭 실패 | 엔드포인트 누락 오탐 | `/web/v1/`과 `/app/v1/` 양쪽 시도 |
| 내부 컨트롤러 포함 | 불필요한 🔴 다수 | `*-internal-*`, QA, batch 제외 |
| server-docs 스냅샷 지연 | Phase 1 false positive | OpenAPI가 최신 — 신규만 🟡 |
| 문서 수치 불일치 | 모듈 수 등 오래된 숫자 | 실제 `ls | wc -l` 기준 |
| **`pnpm openapi` 스테일 캐시** | (해소됨 — 2026-06-12부터 `pnpm openapi` 가 항상 fresh fetch + 타입 재생성) 과거 S-9·S-10 오탐 원인이었음 | 캐시 위치: `scripts/output/.cache-openapi.json` — 오프라인이면 `OPENAPI_SPEC=경로` 폴백 |
