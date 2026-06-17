# 자동화 루프 — 남은 작업

> 개념·루프 모양·스포크 표·사람 역할·불변은 설계 정본 [`.claude/knowledge/automation-loop.md`](../.claude/knowledge/automation-loop.md). 여기는 **남은 스포크 구현**만 — 완료 시 항목 삭제.

## 남은 스포크

- **스포크 2 (디자인 토큰 / UI 값)** — Tier-1 스캐너 가동. 남은 빌드 순서: [design-token-sync.md](./design-token-sync.md).
- **스포크 3 (기획/디자인 ↔ 구현 검수)** — `impl-scan`·`spec-check` 가동(부분). 구조화 기획 SoT 입력(회사 기획 AX 방식 확정 대기)·E2E 런타임 증명(백엔드 기동 필요)이 채워지면 커버리지 확장.
- **스포크 4 (신규 기능)** — SoT 가 형상이라 판단 비중 최대. 후속.
