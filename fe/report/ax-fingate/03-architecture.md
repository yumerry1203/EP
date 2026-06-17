# 03. 아키텍처 — 매니페스트 · 파이프라인 · 자동화 루프

## 토대 — 작업 매니페스트 (SoT) + 결정적 진행률
`registry/unit-registry.yaml` 이 화면별 **기획(Figma planning)↔디자인(Figma design)↔개발(code·api·e2e)** 을 `screenCode` 한 키로 엮는다. 진행률은 "상태 입력" 없이 **결정적으로 파생**:

| 단계 | "완료" 판정 (AI 아님) |
|------|----------------------|
| 기획 | Figma planning 노드 존재 |
| 디자인 | Figma design 노드 존재 |
| 개발 | code 경로 + 테스트 통과 + OpenAPI 일치 (unit-audit·openapi-sync) |

> AI를 진실(SoT)로 두지 않는다 — 매번 커밋·Figma를 추정하면 비결정적 + 토큰 폭발. AI는 매니페스트 위 **얇은 층**(읽기·초안).

## 자동화 루프 — 모든 스포크 공통 패턴
```
SoT 변경 → [소스 리더] → [결정적 검출기] → [경계형 자동수정] → [검증] → 사람 게이트
```
| 스포크 | SoT | 검출기 | 도구 |
|--------|-----|--------|------|
| 1 API 계약 | 서버 OpenAPI | tsc | `openapi-sync` (원형) |
| 2 디자인 토큰 | 토큰/코드 | 스캐너(regex) | `design-token-scan` |
| 3 기획/QA | 구조화 스펙 | spec↔코드 grep | `unit-audit` |

**일반화되는 것 = 이 패턴 + 하네스**. (정본 `.claude/knowledge/automation-loop.md`)

## 파이프라인 (기획→디자인→개발 한 루프)
```
기획(Figma) ┐
            ├→ 작업 매니페스트(SoT) → [서버]OpenAPI → FE 연동(openapi-sync codegen)
디자인(Figma)┘        │
            결정적 집계 → 읽기전용 대시보드 + AI 챗봇(질의)
   AI는 게이트에서만 초안: 기획요약→디자인체크→OpenAPI계약초안→FE코드초안
```
**자동화 천장: 1→3→2 순** — ① 단계별 AI초안+사람게이트(지금) → ③ drift 동기화 → ② 점진 무인화.

## 스택무관 서버 경계 (OpenAPI)
서버 스택(Spring/Vercel/Firebase) 미정이어도 **계약 경계를 OpenAPI로** 두면 무엇이 와도 FE 파이프라인(`openapi-sync`)이 그대로 소비. 현재 외부 Gateway도 동일 방식 → 서버가 모노레포로 들어와도 동일 경계. **contract-first 유지.**

> 시각 버전: [index.html](./index.html) §2·§5·§8. 기획/디자인 AX → [04](./04-planning-ax.md)·[05](./05-design-ax.md)
