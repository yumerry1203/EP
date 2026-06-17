# 현업표준 업그레이드 (standards-upgrade)

> **한 줄**: web↔app 수렴(conventions SSOT) 위에서, 현업 표준 대비 남은 갭을 닫는 **채택 확정**(FE 리드 승인) 개선 목록 — 각 문서는 다음 세션이 바로 실행 가능한 스펙.
> **규약**: 남은 작업만 기재. 완료된 항목 문서는 **삭제**한다(이력은 git).
> **정본 관계**: 컨벤션 규칙은 [`.claude/knowledge/conventions.md`](../../.claude/knowledge/conventions.md), 작업 순서는 [`../ROADMAP.md`](../ROADMAP.md), 수렴 잔여는 [`./08-convergence-remainder.md`](./08-convergence-remainder.md) — 여기와 중복 기재 금지.

## 착수 순서 (ROI·의존성)

| # | 문서 | 한 줄 | 공수 | 우선 |
|---|------|------|------|------|
| 1 | [06-message-catalog.md](./06-message-catalog.md) | 사용자 문구 카탈로그 중앙화 — **webAdmin 전 도메인 이관 완료**, appUser 흡수·카피 통일 잔여 | 도메인당 ~1h | **진행 중(appUser 잔여)** |
| 2 | [04-commitlint-scope.md](./04-commitlint-scope.md) | 커밋 스코프 규칙 L1(기계) 승격 — commitlint + lefthook | 0.5일 | **마지막** (도입 확정·다른 작업 후·warn-first·CI 없이·공지 선행) |
| 3 | [03-query-options-factory.md](./03-query-options-factory.md) | `queryOptions()` 팩토리 표준 | 규칙만 | **보류** (트리거 게이트 — prefetch 실수요·타입 실버그·공식 deprecated·후임 요청) |
| 4 | [05-turborepo-cache.md](./05-turborepo-cache.md) | turbo 태스크 캐시 — CI 시간 단축 | 0.5~1일 | **도입 보류** (앱2+패키지4 규모 ROI 낮음) |

## 기각 (재론 방지 기록)

| 항목 | 기각 사유 |
|------|----------|
| `@repo/shared` 유틸 패키지 신설 | 공유 유틸 1건(classifySystemError)뿐 — `@repo/api` error-utils로 충분. 3건+ 누적 시 재검토 |
| app에 widgets/도메인 네스팅 | app 규모(7 features)에 과설계. 15+ 파일 도메인 발생 시 |
| Storybook·Sentry | 팀 결정 제외 (ROADMAP 명시) — 재론 금지 |
| FSD 공식 linter(steiger) 전면 도입 | 커스텀 도메인 네스팅 룰 표현 불가 — 기존 ESLint 블록이 더 정밀. 보조 파일럿만 선택지 |
| FSD segment(`ui/`·`model/`) 도입 | 레포 "flat·model/ 금지" 원칙과 충돌 — `_shared/` 등급이 동일 문제를 원칙 유지로 해결 |
| schedule ↔ option-schedule 도메인 분할 | 한 화면(일정관리)이 두 도메인을 조립하게 돼 경계 악화. `_shared/` 재구조화로 충분 |
