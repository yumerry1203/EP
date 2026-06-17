# design-token-sync — 남은 작업

> 설계 정본은 [`.claude/knowledge/design-token-sync.md`](../.claude/knowledge/design-token-sync.md) (루프 우산 = [`.claude/knowledge/automation-loop.md`](../.claude/knowledge/automation-loop.md) 스포크 #2, 비교 엔진 사상 = [`.claude/knowledge/design-qa.md`](../.claude/knowledge/design-qa.md)). 여기는 **남은 구현 순서**만 — 완료 시 항목 삭제.

## 남은 빌드 순서

> Tier-1 스캐너(className arbitrary, 양앱, 비차단)는 가동 — `pnpm design-token-scan`(`scripts/design-token-scan.mjs`). 아래부터 남음.

1. **Tier-2** inline / `StyleSheet.create` AST 검출 + value→token 역인덱스 기반 색상 수정 제안
2. **자동 수정** exact-only + allowlist 확장
3. **`validate-nativewind` 훅 흡수**(스캐너 lib 단일 호출로 양앱 일관) · `design-token-guardian` 는 판단 역할로 재정의
4. **Figma → token write-back** (MCP `get_variable_defs` → `scripts/design-token-diff.mjs` MAPPING leaf) · UNMAPPED 보고
5. **dead / impact 패스** (역인덱스 구축 시 usage 인덱스 동시 구축)
6. (트리거 시 — 토큰 churn↑ / 멀티브랜드 / 다크모드) 생성 파이프라인 승급(Tokens Studio → DTCG → Style Dictionary), write-back·MAPPING 폐기

## 선행 결정 (사람 확인 필요)

- **Figma fileKey·플랜 티어** — MCP `get_variable_defs` 경로면 무관. nightly cron 자동화는 Enterprise REST 필요.
- **자동수정 게이트** — 비차단 리포트(권장 시작) vs 차단.
- **allowlist 위치** — 중앙 config + inline `// design-token-ignore` (권장: 둘 다).
- **MAPPING 소유** — 신규 Figma var → 토큰 leaf 추가 승인 주체(현재 FE 리드).
