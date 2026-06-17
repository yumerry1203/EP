# 08. 현재 구현 현황 (as-is)

> "지금 무엇이 실제로 돌아가나" — 사실 기준. 시각 버전 [current-state.html](./current-state.html).
> 범례: 🟢 운영 중 · 🟠 부분/휴면 · ⚪ 미착수 · `[AI]` AI기반 · `[det]` 결정적 스크립트

## 🟢 운영 중 (LIVE)
| 항목 | 무엇 | 증거 | 유형 |
|------|------|------|------|
| CI `review:ai` | **모든 MR Claude Code 자동 코드리뷰** | `.gitlab-ci.yml` review | `[AI]` |
| openapi-sync | 서버 OpenAPI↔`@repo/api` 동기화, 드리프트=컴파일에러 | `pnpm openapi`·`generated/openapi.ts` | `[AI][det]` |
| API codegen | 30 모듈 OpenAPI 파생(Pick+키가드) | `packages/api/src/modules` ×30 | `[det]` |
| **design-token-scan** | arbitrary class+inline+NativeWind 검출(비차단) | `pnpm design-token-scan` (26테스트) | `[det]` |
| Claude 하네스 | 에이전트 11·스킬 4·지식 13·커맨드 4·훅 2 | `.claude/` | `[AI]` |
| Figma MCP | 토큰·화면 메타 읽기 | 세션 MCP | `[AI]` |
| unit-audit 스킬 | 화면별 기획↔코드 정합·구현여부 판정 | `.claude/skills/unit-audit` | `[AI]` |
| PostToolUse 훅 | 편집 즉시 eslint --fix + NativeWind 검사 | lint-on-edit·validate-nativewind | `[det]` |
| CI verify·lefthook | MR lint+type-check+test, pre-commit/push | `.gitlab-ci.yml`·`lefthook.yml` | `[det]` |
| 자동 테스트 | webAdmin 891 · appUser 353 | `pnpm test`·`pnpm e2e` | `[det]` |

## 🟠 부분 / 휴면
- `design-token-diff` — 스크립트 존재하나 실사용 X(비교 두 쪽이 모두 FE라 드리프트 구조 없음) → sync로 전환 필요.
- 작업 매니페스트(`unit-registry`) — 골격 존재, planning 노드 일부 채워짐(별 세션 진행).
- registry 스냅샷(`design-token-figma.json`·`figma-files.json`·`spec/`).

## ⚪ 미착수 (계획)
design-token-sync 심화(자동수정·AST·Figma write-back) · 진행률 롤업·대시보드 · as-built 생성기 · spec↔OpenAPI 계약검증 · 비개발자 surface · Code Connect · 스포크 3(기획/QA 자동검증)·4(신규기능).

## 한 줄 위치
- **개발**: 상당 자동화(계약 동기화·codegen·AI MR리뷰·테스트·하네스).
- **디자인**: 착수 직전(Figma MCP 있음, 토큰 동기화 1순위 — 일부 가동).
- **기획·진행률/WBS**: 미착수(매니페스트·스펙검증·as-built가 진입점).

> 남은 작업 상세 → [next-steps.md](./next-steps.md)
