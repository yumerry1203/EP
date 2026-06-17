# fe 코드 품질 — 남은 작업

> **범위**: `webAdmin` + 공유 `packages/{api,common-code,design-token,icons}` 코드 품질. **web↔app 컨벤션 수렴**(appUser 대조 포함)은 아래 트랙으로 분리.
> **기준**: 코드베이스 직접 대조. 완료 항목·점수·이력은 싣지 않는다 — *실제 남은 작업만*.
> **정본**: [`fe/CLAUDE.md`](../CLAUDE.md) · [`.claude/knowledge/`](../.claude/knowledge/README.md) · [`webAdmin/docs/`](../webAdmin/docs/README.md).

## 트랙

> **전체 작업 순서**: [ROADMAP.md](./ROADMAP.md) — 시점·상황 기반 우선순위 (하네스·수렴 → 보안 quick win → 자동화 → 앱 E2E → OWASP 잔여)

| 경로 | 범위 |
|------|------|
| (이 문서 아래) | webAdmin + 공유 패키지 **코드 품질** 남은 작업 |
| [standards-upgrade/](./standards-upgrade/README.md) | **현업표준 업그레이드** — message catalog(진행)·commitlint(마지막)·queryOptions(보류)·turbo(보류). 항목별 실행 스펙·기각 기록은 standards-upgrade/README 정본 |
| [feature-audit.md](./feature-audit.md) | **자동화 전수 지도 + 피처 유닛 감사(`/unit-audit`) 도입·운영 계획 + app Phase 2.** 운영 도구(registry·playbook·SKILL)는 [`.claude/skills/unit-audit/`](../.claude/skills/unit-audit/SKILL.md), 시각 QA 메커닉은 [`.claude/knowledge/design-qa.md`](../.claude/knowledge/design-qa.md) — 이 문서는 *판단·결정·잔여*만 |
| [harness-audit.md](./harness-audit.md) | webAdmin·appUser 하네스(ESLint·reviewer·hook·CI) 잔여 — `useAuthStore` cross-domain read 점진 이관·선택적 ESLint 룰 승격(저ROI) |
| [api-ready-inventory.md](./api-ready-inventory.md) | **`@repo/api` 계약 有 · FE 소비처 無** — OpenAPI+server-docs 양축 확인된 실제 서버 엔드포인트(코드관리·코드매핑·구독 도메인 미구축 + 행사 서브플로우 미배선). 화면 작업 시 그대로 소비, 삭제 금지 |
| [automation-loop.md](./automation-loop.md) | 자동화 루프 **남은 스포크**(스포크 3 검수 SoT 입력·스포크 4 신규기능). 설계 정본은 [`.claude/knowledge/automation-loop.md`](../.claude/knowledge/automation-loop.md) |
| [design-token-sync.md](./design-token-sync.md) | 디자인 토큰 거버넌스 루프 **남은 빌드 순서**(Tier-2~Figma write-back). 설계 정본은 [`.claude/knowledge/design-token-sync.md`](../.claude/knowledge/design-token-sync.md) |

> **피처 유닛 감사**(`/unit-audit`) 운영 도구는 [`.claude/skills/unit-audit/`](../.claude/skills/unit-audit/SKILL.md), 자동화·감사 *계획*은 [feature-audit.md](./feature-audit.md), OWASP·OTA 잔여는 [ROADMAP §2·§5](./ROADMAP.md).

---

## 의도적 비대상 (작업 아님)

- **CSP·보안 헤더** — FE 코드 아님. 리버스 프록시/배포 레이어 책임.
- **format 유틸 중복**(webAdmin date-fns ↔ appUser vanilla — `formatPhone`·`formatNumber`·`truncate` 개념상 중복이나 시그니처 상이) **· httpOnly 미사용**(AT localStorage 공유 타협) **· 얇은 `logger` 래퍼 미도입** — `fe/CLAUDE.md`·하위 `docs/*`에 *의도적 유지*로 명시된 트레이드오프.

## 검증

```bash
pnpm check                  # lint + type-check + test
pnpm type-check:admin:e2e   # webAdmin E2E 스펙 TS
pnpm openapi                # @repo/api ↔ Gateway OpenAPI
```
