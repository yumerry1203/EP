---
name: docs-review
description: |
  Use when verifying fe monorepo documentation accuracy, when docs may have drifted
  from the codebase, after major refactors, before releases, or when the user says
  "문서 검증", "docs 리뷰", "문서 동기화", "docs sync", "컨벤션 검증".
  Covers webAdmin/docs/*, appUser/docs/*, CLAUDE.md files, and README.md files.
---

# Docs Review — 코드베이스 ↔ 문서 정합성 검증 + 자동 수정

> 문서가 코드를 따라가고, 코드가 문서 컨벤션을 따르는지 양방향 검증

## 언제 쓰나

- 문서가 코드베이스와 일치하는지 확인하고 싶을 때
- 코드가 문서에 기술된 컨벤션을 지키는지 검증하고 싶을 때
- 대규모 리팩터·피처 추가 후 문서 동기화
- 릴리즈 전 문서 품질 확인
- "문서 검증해줘", "docs 리뷰", "컨벤션 검증"

**쓰지 마** — API 스펙 검증만 필요하면 `/api-review`. 단일 파일 확인은 직접 Read.

## 검증 범위

```
Direction A: 문서 → 코드  (문서의 주장이 코드와 일치하는가?)
Direction B: 코드 → 문서  (코드가 문서 컨벤션을 따르는가?)
```

## 검증 대상 문서

| 그룹 | 파일 |
|------|------|
| **루트** | `fe/CLAUDE.md`, `fe/README.md` |
| **webAdmin** | `webAdmin/CLAUDE.md`, `webAdmin/docs/*.md` (ARCHITECTURE, COMPONENT-GUIDE, COMMON-CODE-GUIDE, FRONTEND-DEVELOPMENT-GUIDE, TESTING-GUIDE, FORM_VALIDATION_GUIDE, DESIGN-TOKEN-GUIDE, SETUP-GUIDE, README) |
| **appUser** | `appUser/CLAUDE.md`, `appUser/docs/**/*.md` (루트 md, `expo/`, `APPUSER-*.md` 포함 — ARCHITECTURE, CONVENTION, …) |
| **Claude 설정** | `fe/.claude/README.md`(인덱스) · `fe/.claude/**/*.md` — 에이전트·스킬·커맨드·훅. **knowledge/** 는 장기 SSOT이나 코드·`@repo/api`와 충돌 시 소스가 정본 |

선택적 실행: "webAdmin 문서만", "appUser docs만", "ARCHITECTURE만" — 사용자가 범위를 좁히면 해당 그룹만 실행. **"fe 전체 md"** 요청 시 위 표 전 그룹(+ `packages/*/README.md` 등)을 순회한다.

**appUser 제외 명시 시**: `appUser/CLAUDE.md`·`appUser/docs/**`·`appUser/README.md`는 Phase 1·2에서 **대상에서 빼고**, 루트 `fe/README.md`의 appUser 표 등 **앱 한 줄 소개만** 남아 있으면 해당 절은 검증하지 않거나 `appUser/package.json`과만 필요 시 단독 대조한다.

---

## Phase 1: 문서 → 코드 (문서 주장 검증)

문서에 기술된 사실적 주장이 실제 코드베이스와 일치하는지 검증한다.

### 검증 카테고리

| # | 카테고리 | 검증 방법 | 심각도 |
|---|---------|----------|--------|
| 1 | **파일 경로 존재** | 문서에 언급된 경로 → `Glob`으로 존재 확인 | 🔴 없으면 |
| 2 | **디렉터리 트리** | 문서의 트리 구조 → 실제 `ls`/`Glob`과 비교 | 🔴 불일치 |
| 3 | **버전 번호** | 문서의 버전 → `package.json` 비교 | 🟡 불일치 |
| 4 | **컴포넌트 Props/Variants** | 문서의 prop 목록 → 소스 `interface`/`type` 비교 | 🔴 불일치 |
| 5 | **Export 목록** | 문서의 named export 목록 → barrel/소스 비교 | 🔴 불일치 |
| 6 | **Provider 순서** | 문서의 중첩 순서 → `_layout.tsx`/`index.tsx` 비교 | 🔴 불일치 |
| 7 | **수치 (모듈 수, 피처 수)** | 문서의 카운트 → 실제 카운트 비교 | 🟡 불일치 |
| 8 | **코드 스니펫** | 문서의 예시 코드 → 실제 패턴 비교 | 🟡 불일치 |
| 9 | **Import 경로 예시** | 문서의 import 예시 → TS 해석 가능 여부 | 🔴 해석 불가 |
| 10 | **TODO/완료 상태** | ~~취소선~~ 항목 → 실제 구현 여부 | 🟡 불일치 |

### 카테고리별 검증 절차

**1. 파일 경로 존재**

문서에서 백틱으로 감싼 경로(`src/features/...`, `shared/ui/...` 등)를 추출하여 존재 확인:

```bash
# 문서에서 경로 패턴 추출 (예시)
grep -oE '`[a-zA-Z@/._-]+\.(ts|tsx|js|md|json)`' <doc-file>
# 각 경로 → Glob으로 존재 확인
```

**2. 디렉터리 트리**

문서의 tree/구조 블록과 실제 디렉터리 비교:
- `webAdmin/docs/ARCHITECTURE.md` §5 파일 트리
- `appUser/docs/ARCHITECTURE.md` 전체 트리
- `fe/README.md` 루트 구조

판정 기준:
- `...` (ellipsis) 로 끝나는 목록은 **의도적 생략** — 추가 파일이 있어도 🟢
- `__tests__/` 디렉터리는 아키텍처 트리에서 관례적 생략 — 없어도 🟢
- git untracked 신규 파일(`??`)은 WIP이므로 🟡 (머지 후 문서화 필요 표기)
- 문서에 있지만 실제 없는 파일 → 🔴

**3. 버전 번호**

`appUser/docs/ARCHITECTURE.md` 기술 스택 테이블의 버전 → `appUser/package.json` 비교:
```bash
node -e "const p=require('./appUser/package.json'); console.log('expo:', p.dependencies?.expo, 'react:', p.dependencies?.react, 'nativewind:', p.dependencies?.nativewind)"
```

**4. 컴포넌트 Variants/비자명 Props + 소스 포인터** (3+2 반영)

`*/docs/COMPONENT-GUIDE.md`는 3+2 이후 **전체 Props 인터페이스를 소스 포인터로** 두고 **큐레이션(variant 목록·용도표·비자명 prop·함정)만** 기술한다. 검증:
- 기술된 variant 목록(`Button`·`Badge` 등) → 소스 `shared/ui/styles/*.variants.ts`·`shared/ui/*.tsx` 와 일치
- "정본은 소스 `XxxProps`"·"`PopupProps` 참고" 같은 포인터의 **대상 타입/파일이 실제 존재**하는지(전체 prop 재현이 없으므로 prop 단위 drift 비교는 불요)
- `AppBottomSheet` snapPoints 기본값 등 문서에 **남겨둔 구체 값** → 소스 일치
- **(3+2 공통) 포인터 유효성**: `[…](./X.md#§Y)`·"정본 §N"·"소스 `path`" 링크의 대상 §앵커·파일이 실재하는지 — 룩업을 소스로 옮긴 만큼 포인터가 깨지지 않아야 함

**5. Export 목록**

문서에 "이 컴포넌트들이 `shared/ui`에 있다"고 나열한 것 → 실제 export 확인:
```bash
# appUser shared/ui barrel export 확인
grep "export" appUser/src/shared/ui/index.ts
```

**6. Provider 순서**

문서의 Provider 중첩 순서 코드 스니펫 → 실제 `_layout.tsx` 또는 `main.tsx` 비교.

**7-10. 수치, 스니펫, import, TODO**

각각 실제 코드베이스 카운트·패턴·경로 해석·구현 여부와 비교.

---

## Phase 2: 코드 → 문서 (컨벤션 준수 검증)

문서에 기술된 규칙을 코드가 실제로 따르고 있는지 검증한다.

### webAdmin 컨벤션 검증

| 규칙 출처 | 검증 항목 | 검증 방법 |
|-----------|----------|----------|
| ARCHITECTURE.md | `model/` 폴더 없음 (flat 구조) | `Glob('webAdmin/src/features/**/model/')` 비어야 함 |
| ARCHITECTURE.md | 형제 서브도메인 cross-import 금지 | Grep으로 siblings import 패턴 검사 |
| ARCHITECTURE.md | `api/` 폴더 없음 — @repo/api 직접 | `Glob('webAdmin/src/features/**/api/')` 비어야 함 |
| ARCHITECTURE.md §2.B | `__tests__/` 폴더 없음 (test co-location) | `Glob('webAdmin/src/features/**/__tests__/')` 비어야 함 |
| COMPONENT-GUIDE.md | `displayName` 설정 | shared/ui/*.tsx에서 `displayName` 존재 검사 |
| COMPONENT-GUIDE.md | 컬럼 정의 분리 파일 | 기존 분리 파일이 실제 존재하는지 |
| FRONTEND-DEV-GUIDE.md | @repo/common-code 경유 | `useCommonCodeStore` 직접 import 금지 |

### appUser 컨벤션 검증

| 규칙 출처 | 검증 항목 | 검증 방법 |
|-----------|----------|----------|
| CONVENTION.md | 화살표 함수만 | `Grep('export default function\|export function ')` 0건이어야 |
| CONVENTION.md | `displayName` 필수 | 모든 exported 컴포넌트에 `.displayName` |
| CONVENTION.md | 파일명 PascalCase(컴포넌트)/camelCase(훅) | Glob 결과에서 패턴 검사 |
| CONVENTION.md | Light FSD flat | `Glob('appUser/src/features/**/model/')` 비어야 함 |
| COMPONENT-GUIDE.md | `<Text variant>` 필수 | `<Text>`에 variant 없으면 위반 |
| COMPONENT-GUIDE.md | AppList 사용 (FlatList 금지) | `Grep('FlatList')` 0건이어야 |
| COMPONENT-GUIDE.md | haptic 경유 | `Grep('from.*Haptics')` 금지, `@/shared/lib/haptic` 사용 |
| ARCHITECTURE.md | `@repo/api` 직접 import | `shared/api/`에 래퍼 없어야 |

### 공통 컨벤션 검증

| 규칙 출처 | 검증 항목 |
|-----------|----------|
| fe/CLAUDE.md | arbitrary `rounded-[...]` 금지 |
| fe/CLAUDE.md | `eslint-disable` / `@ts-ignore` / `@ts-expect-error` 신규 추가 금지 (기존 대비 증가 여부) |
| fe/CLAUDE.md | 한국어 용어 통일 8항목 (금지 용어 → 필수 용어) |

---

## 실행 전략

### 병렬 에이전트 디스패치

```
┌─ Agent A (general-purpose): Phase 1 — webAdmin 문서 → 코드 검증
├─ Agent B (general-purpose): Phase 1 — appUser 문서 → 코드 검증
├─ Agent C (webAdmin-reviewer): Phase 2 — webAdmin 컨벤션 준수
└─ Agent D (appUser-reviewer): Phase 2 — appUser 컨벤션 준수
```

루트 문서(`fe/CLAUDE.md`, `fe/README.md`)는 Agent A 또는 B 중 하나가 함께 검증.

### 선택적 실행

사용자가 범위를 좁히면 해당 에이전트만 디스패치:
- "webAdmin만" → Agent A + C
- "appUser만" → Agent B + D
- "컨벤션만" → Agent C + D (Phase 2만)
- "문서 정합만" → Agent A + B (Phase 1만)
- "ARCHITECTURE만" → 해당 파일만 대상으로 축소 실행

---

## Phase 3: 자동 수정

Phase 1~2 결과를 종합한 뒤, 드리프트가 발견된 항목을 수정한다.

### 수정 원칙

```dot
digraph fix_decision {
  "드리프트 발견" -> "코드가 정답?";
  "코드가 정답?" -> "문서 업데이트" [label="yes"];
  "코드가 정답?" -> "사용자에게 확인" [label="unclear"];
  "사용자에게 확인" -> "문서 업데이트" [label="문서가 잘못"];
  "사용자에게 확인" -> "코드 수정 제안" [label="코드가 잘못"];
}
```

- **문서 드리프트** (파일 경로·버전·트리·수치 불일치): 코드가 source of truth → **문서를 자동 수정**
- **컨벤션 위반** (코드가 문서 규칙 미준수): 위반 목록을 보고서에 기록 → **사용자 판단 후 수정**
- **양쪽 모호** (문서도 코드도 어느 쪽이 맞는지 불명확): **사용자에게 확인** 후 처리

### 문서 수정 시 규칙

1. 기존 문서 스타일·포맷 유지 (마크다운 헤딩 레벨, 테이블 형식, 코드 블록 언어 태그)
2. 변경 최소화 — 드리프트 부분만 수정, 주변 텍스트 리라이트 금지
3. 수정 후 변경 요약을 보고서에 기록

---

## 리포트 출력 형식

상세 보고서·점수·통과 내역은 **채팅으로만 공유**하고, **미해결·actionable 항목만** `fe/report/`(남은 작업)에 반영한다 — 점수·이력·완료 표기는 report/에 남기지 않는다. 확정 스펙·규약은 해당 앱 `docs/`·`.claude/knowledge`를 갱신한다.

```markdown
# Docs Review Report

> (선택) 실행 시점 / 검증 범위: 전체 · webAdmin만 · appUser만

---

## Phase 1: 문서 → 코드 (문서 주장 검증)

### 🔴 Critical (즉시 수정 필요)

| 문서 | 위치 | 주장 | 실제 |
|------|------|------|------|
| ARCHITECTURE.md:L42 | 파일 경로 | `features/event/room/` 존재 주장 | 존재함(일치) / 없음(불일치) |

### 🟡 Warning (확인 필요)

(동일 형식)

### 🟢 Pass

- 검증 항목 N개 통과

---

## Phase 2: 코드 → 문서 (컨벤션 준수)

### webAdmin

| 규칙 | 위반 파일 | 상세 |
|------|----------|------|
| model/ 폴더 금지 | (없음) | ✅ |

### appUser

(동일 형식)

---

## Phase 3: 자동 수정 내역

| 문서 | 변경 | before → after |
|------|------|----------------|
| appUser/docs/ARCHITECTURE.md:L15 | expo 버전 | 55.0.10 → 55.0.15 |

---

## 종합

| Phase | 🔴 | 🟡 | 🟢 |
|-------|------|------|------|
| 1. 문서→코드 | n | n | n |
| 2. 코드→문서 | n | n | n |
| **합계** | **N** | **N** | **N** |
```

---

## 자주 발견되는 드리프트 패턴

| 패턴 | 예시 | 원인 |
|------|------|------|
| **문서의 심볼·경로가 소스와 불일치** | 문서에 함수명이 있으나 해당 식별자 없음 | 리팩터 후 문서 미갱신 |
| **모듈/피처 수 불일치** | 문서의 모듈 개수 ≠ `packages/api/package.json` exports `./` 개수 | 추가 후 README·스킬 수치 동기화 |
| **Provider 순서 변경** | 문서 코드 블록과 실제 불일치 | Provider 추가/제거 후 문서 미갱신 |
| **버전 번호 정체** | 문서 expo 55.0.10, 실제 55.0.15 | 패키지 업그레이드 후 문서 미갱신 |
| **컴포넌트 prop 추가/제거** | 문서에 없는 새 prop, 삭제된 prop 남아있음 | 컴포넌트 수정 후 가이드 미갱신 |
| **디렉터리 트리 변경** | 새 서브도메인 추가, 파일 이동 | 구조 변경 후 ARCHITECTURE 미갱신 |
| **금지 패턴 침투** | `model/` 폴더, FlatList 사용 | 신규 코드에서 컨벤션 미인지 |
| **한국어 용어 위반** | UI에 "고객사", "부서", "멤버" | 용어 통일 이전 코드 잔존 |

## 주의사항

- Phase 1 검증 시 `node_modules/` 경로는 **제외**
- `.claude/knowledge/*.md` 는 장기 레퍼런스·서버 SSOT(`server-docs/docs-api/`) 교차 참조가 많다. **전수 md 동기화 요청이 있으면** 코드·`@repo/api`·앱 `docs/*`와 **사실 불일치만** 최소 수정한다. 이력·프로세스 메타 서술은 넣지 않는다(`fe/.claude/commands/compound.md` 원칙과 동일).
- API 스펙 정합은 `/api-review` Phase 5와 중복 — 이 스킬은 **문서 자체**에 집중
- 수정 후 반드시 `pnpm lint && pnpm type-check` 통과 확인 (코드 수정이 있었을 경우)
- 문서에서 경로를 추출할 때 상대 경로(`features/event/...`)는 해당 앱 루트(`webAdmin/src/` 또는 `appUser/src/`) 기준으로 해석
- `package.json` 의 `^`, `~` prefix 는 **semver range** — 문서의 정확한 버전과 range가 일치하면 🟢
