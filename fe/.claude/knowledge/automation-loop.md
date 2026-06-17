# 자동화 루프 — SoT → 스킬 → 구현 (거버넌스 스포크)

> **개념**: 코드 변경의 출처(Source of Truth)가 바뀌면 → 프롬프트로 해당 스킬 1회 → **검출 → 수정 → 검증** 을, 변경 종류마다 *같은 루프*로 자동화한다. `openapi-sync` 가 그 **원형**(스포크 1).
> **개발자/핸드오프용 실행 가이드(사람용)**: [`.claude/AUTOMATION.md`](../AUTOMATION.md) — 이 문서는 *개념 우산*, 그쪽은 *도구 실행법*.

---

## 루프 모양 (모든 스포크 공통)

```
SoT 변경 → [소스 리더] → [결정적 검출기] → [경계형 자동수정] → [검증] → 사람 게이트
           (스포크별)     (= tsc 역할)       (exact·되돌림가능)   (lint/tsc/재스캔)  (판단만)
```

- 스포크마다 다른 건 **소스 리더 + 검출기 둘뿐.** 루프 모양·리포트 스키마는 공통.
- ⇒ "모든 프로젝트 상위로 모듈식 주입"의 실체 = **공용 루프 + 리포트 스키마 1벌 + 스포크 어댑터 N**.

---

## 스포크

| # | 변경 종류 | SoT | 리더 | 검출기 (= tsc 역할) | 스킬 | 설계 정본 |
|---|---|---|---|---|---|---|
| 1 | API 계약 | 서버 OpenAPI `v3/api-docs` | HTTP fetch | **tsc** — 필드 오류 = 타입 에러 | `openapi-sync` | `.claude/skills/openapi-sync` — **가동 중** |
| 2 | 디자인 토큰 / UI 값 | Figma Variables (colors·typo) | MCP `get_variable_defs` | **스캐너** — 인라인 hex 는 valid TS | `design-token-diff`·`design-token-guardian` | [design-qa.md](./design-qa.md)·[design-token-sync.md](./design-token-sync.md) |
| 3 | 기획/디자인 ↔ 구현 (검수) | registry/spec yaml + 코드 + Figma 노드 | yaml·grep·MCP | **impl-scan·spec-check** — 존재·배선·카피 결정적 grep | `unit-audit` | `.claude/skills/unit-audit` — **가동 중**(부분) |
| 4 | 신규 기능 | 스펙 / 시안 | (혼합) | 판단 비중 최대 | (후속) | — |

> 순서: 1 → 2 → 3 → 4. **4가 마지막** = SoT 가 형상이라 결정적 환원이 가장 약하다.
> 스포크 3 보강 대기: 구조화 기획 SoT(회사가 Sheets 외 방식 + 기획 AX 모색 중)·E2E 런타임 증명. 도구(impl-scan·spec-check)는 가동 중, SoT 입력만 채워지면 커버리지 확장. (app design 노드는 2026-06-16 백필 완료.)

---

## 사람 역할 — 없어지는 게 아니라 이동

- **개발자** → 하네스(스킬·검출기·스키마) 유지. *하네스가 곧 제품*.
- **디자이너** → Figma 디자인 시스템·화면 저작.
- **기획자** → 구조화 QA 입력. **구조화 QA** = 자동, **판단 QA** = 게이트.

---

## 불변 (모든 스포크 적용)

1. **코어 검출은 결정적** — AI 추측 ❌, AI 는 해석·수정만.
2. **자동수정은 exact·경계 명확 + 되돌림 가능한 diff** — 모호하면 게이트.
3. **갭은 삭제 금지·보고** — 매핑 없는 항목은 추측 말고 사람에게.
4. **구조화 vs 판단** 이 자동화 한계선. 판단은 게이트로.

---

## 정본 / 연계

- 스포크 1: `.claude/skills/openapi-sync`, `scripts/verify-api-openapi.mjs`
- 스포크 2: [design-token-sync.md](./design-token-sync.md) · [design-qa.md](./design-qa.md) · [design-tokens.md](./design-tokens.md)
