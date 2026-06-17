# fe 코드베이스 품질 감사 — 남은 개선 작업

> 현업 표준(FE 모노레포) 대비 식별된 **남은 개선 작업**만. 강제 규칙 정본은 [`.claude/knowledge/conventions.md`](../../.claude/knowledge/conventions.md)·`*/CLAUDE.md`.

## 인덱스

| # | 카테고리 | 남은 작업 |
|---|---------|----------|
| [01](./01-architecture.md) | 아키텍처·경계 | 대형 shared 컴포넌트·feature 모달 분해 |
| [03](./03-testing.md) | 테스트 | 커버리지 디렉터리별 임계 + app E2E 착수 |
| [06](./06-accessibility.md) | 접근성 | 남은 작업 없음 — 내부 어드민, full WCAG de-scope (컴포넌트·폼 axe·키보드 상시) |
| [07](./07-performance.md) | 성능 | main 청크 라우트 lazy 분할 + lottie lazy + 리렌더 점검 |

## 개선 우선순위 (ROI순)

| 우선 | 항목 | 카테고리 |
|------|------|---------|
| ★★★ | 대형 shared 컴포넌트 분해(`data-grid` 1419·`tree-multi-select` 970·`tree-list` 589) — 안정 컴포넌트라 회귀 가드 선행 | 01·07 |
| ★★ | main 청크 라우트 lazy 분할 + lottie lazy (TanStack Router 라우트 lazy) | 07 |
| ★ | 커버리지 디렉터리별 임계(글로벌 70% 폐기 → 로직 경로 高임계) | 03 |
| ★ | 대형 feature 모달 분해(`OptionScheduleSetModal` 563 등) | 01 |
| ★(시점) | app E2E 착수 — 도구 결정은 [ROADMAP §4](../ROADMAP.md) | 03 |

## 검증 명령

```bash
pnpm check                  # lint + type-check + test
pnpm type-check:admin:e2e   # webAdmin E2E 스펙 TS
pnpm openapi                # @repo/api ↔ Gateway OpenAPI (계약 게이트)
pnpm audit                  # transitive 취약점 (CI 비강제)
```
