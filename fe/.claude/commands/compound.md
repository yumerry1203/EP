---
description: "CLAUDE·docs·knowledge·에이전트/스킬이 실제 코드와 어긋나면 정본 위치에 반영한다."
---

인덱스: [`.claude/README.md`](../README.md)

# /compound — 코드·문서·설정 정합

`.claude`·`knowledge`·`CLAUDE.md`에 적힌 내용은 **현재 소스·패키지가 정본**이다. 불일치를 발견하면 즉시 수정한다.

## 절차

### 1. 불일치 여부 점검

- `fe/CLAUDE.md`, `webAdmin/CLAUDE.md`, `appUser/CLAUDE.md`, 각 앱 `docs/*`가 **실제 코드·경로**와 같은지
- `.claude/knowledge/*.md`가 **현재 구조·엔드포인트·파일 위치**와 같은지
- `.claude/agents/*.md`, `.claude/skills/*/SKILL.md`에 **구식 버전·잘못된 경로·잘못된 개수**가 없는지

### 2. 수정 위치 분류 (4계층 소유권 맵)

| 내용 유형 (계층) | 정본 파일 |
|-----------|-----------|
| 패턴화 가능한 good/bad — 기계강제 (L1) | ESLint rule · `.claude/hooks/` (`lint-on-edit`·`validate-nativewind`) |
| good/bad 예시·위반 케이스·참조용 팩트 — 기계강제 가능 (L2) | `.claude/knowledge/<주제>.md` 또는 reviewer agent (**강제 SSOT**). docs의 good/bad는 사람용 상세일 뿐 reviewer 강제 근거가 아니며, 강제 규칙은 docs에 복제하지 않고 `.claude`로 링크 |
| 짧은 명령형 규칙 — **예시 없이**, always-on (L3) | 공통: `fe/CLAUDE.md` / 앱별: `webAdmin/CLAUDE.md` · `appUser/CLAUDE.md` (+ 탐색 인덱스 유지) |
| why·다이어그램·셋업·**큐레이션 레퍼런스**(용도→컴포넌트표·variant·함정·플로우·결정규칙) — 사람용 (L4) | 각 앱 `docs/*` (AI는 탐색 인덱스로 필요 시 Read) |
| **룩업 레퍼런스 = 소스 복제**(Props 인터페이스·import·기본사용 코드·config·소스 재현) | **소스 정본** (`docs`엔 1줄 포인터만 — `XxxProps`·`*.variants.ts`·실제 파일) |
| 반복 검증 절차 | `.claude/skills/<name>/SKILL.md` |
| 에이전트 역할·체크리스트 | `.claude/agents/<name>.md` |

> 위 표가 4계층 소유권 맵의 정본이다(구 지식 아키텍처 트랙 종료·폴더 제거됨). **always-on(CLAUDE.md)에 코드 예시를 중복하지 않는다** — 규칙은 L3 한 줄, 예시는 L2(knowledge)·docs로. 한 사실 = 한 파일(SSOT), 나머지는 링크.
> **3+2 원칙(docs 슬림)**: docs에 *소스를 복제한 룩업*(Props·코드·config)·*사용 예시 코드블록*·*구현 산문 재서술*을 두지 않고 **소스/`.claude` 포인터**로. *큐레이션*(at-a-glance 표·variant·함정·플로우)만 docs 유지. 인용된 §앵커(예: ARCHITECTURE §2·§8·§10, COMPONENT-GUIDE §7)는 보존.
> **강제 SSOT = `.claude`(reviewer 경로)**: `review:ai`는 `.claude/agents/*-reviewer.md`만 로드 → 기계강제 가능 규칙(good/bad·금지·필수)은 `.claude`(knowledge·reviewer·CLAUDE.md)에 둔다. **docs를 reviewer 필수 Read에 넣지 않고**(판단 보조만), 강제 규칙을 docs에 복제하지 않고 `.claude`로 링크. 신규 작업: 강제는 `.claude`, 사람설명은 docs — **같은 문장을 양쪽에 쓰지 않는다**(드리프트 방지).

로컬 에이전트 힌트(`~/.claude/projects/.../memory/`)는 **팀 규약·위 표와 중복되지 않게** 짧게만 둔다.

### 3. 확인 후 편집

수정 후보를 표로 제시하고, 승인된 항목만 적용한다.

## 원칙

- **현재 상태만**: 날짜 타임라인·변경 이력 서술 금지. 코드가 바뀌면 문서·에이전트 설명도 함께 갱신
- **중복 방지**: 추가 전 `Grep`으로 기존 문구 확인
- **불일치 없으면** "수정 사항 없음"으로 끝낸다

## 에이전트·스킬 목록 (역할)

### Work

| 에이전트 / 스킬 | 역할 |
|----------------|------|
| `webAdmin-developer` | webAdmin 기능 구현 |
| `appUser-developer` | appUser 기능 구현 |
| `rn-expo-senior` | Expo SDK / EAS / Metro 심화 |
| `docs-writer` | 문서 작성 |

### Review

| 에이전트 / 스킬 | 역할 |
|----------------|------|
| `webAdmin-reviewer` | webAdmin 코드 리뷰 |
| `appUser-reviewer` | appUser 코드 리뷰 |
| `appUser-codex-reviewer` | appUser 2nd opinion (GPT-5.4-mini via Codex MCP) — `/review-with-codex` 에서 사용 |
| `api-spec-verifier` | API 서버 스펙 정합 검증 |
| `openapi-spec-verifier` | OpenAPI 3.1 스펙 검증 |
| `design-token-guardian` | 토큰 드리프트 검사 |
| `appUser-device-tester` | appUser iOS 디바이스 테스트(스모크·기획대조) — `/dt` |
| **`/api-review`** | 5-Phase 전체 API 정합성 검증 — [`skills/api-review/SKILL.md`](../skills/api-review/SKILL.md) |
| **`/docs-review`** | 문서 ↔ 코드베이스 동기화 검증 — [`skills/docs-review/SKILL.md`](../skills/docs-review/SKILL.md) |
